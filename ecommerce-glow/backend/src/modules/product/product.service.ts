import { nanoid } from "nanoid";
import { Types, type FilterQuery } from "mongoose";
import { AppError } from "../../shared/appError.js";
import { buildPageMeta, resolvePage, resolvePageSize } from "../../shared/pagination.js";
import { env } from "../../config/env.js";
import type { ObjectIdLike, PageMeta, UploadedFiles } from "../../shared/types.js";
import {
    buildFolder,
    destroyFile,
    destroyFiles,
    destroyFolder,
    uploadToFolder,
} from "../../shared/services/cloudStorage.service.js";
import { categoryRepository } from "../category/category.repository.js";
import { brandRepository } from "../brand/brand.repository.js";
import { reviewRepository } from "../review/review.repository.js";
import { productRepository } from "./product.repository.js";
import { buildKeywordPatterns } from "./product.search.js";
import type { IProduct, ProductDocument } from "./product.model.js";

const CLOUD_FOLDER = "Products";

/** Both field names are accepted for the secondary images. */
const extractSubImages = (files: UploadedFiles): Express.Multer.File[] =>
    files?.subImages ?? files?.subdefaultImage ?? [];

/** Fields an admin is allowed to change after creation. */
const UPDATABLE_FIELDS = [
    "name",
    "description",
    "price",
    "discount",
    "availableItems",
    "category",
    "subCategory",
    "brand",
    "isPublished",
] as const;

export interface CatalogFilters extends Record<string, unknown> {
    keyword?: string;
    minPrice?: string | number;
    maxPrice?: string | number;
    minRating?: string | number;
    page?: unknown;
    limit?: unknown;
    fields?: unknown;
    sort?: unknown;
}

/**
 * The reference filters arrive as strings. A plain find casts them; an
 * aggregation does not, so an id left as a string matched nothing and a price
 * order combined with a category came back empty. Casting here means both
 * query paths read the same filter.
 */
const toObjectIds = (value: unknown): unknown => {
    const cast = (item: unknown) =>
        typeof item === "string" && Types.ObjectId.isValid(item) ? new Types.ObjectId(item) : item;

    if (value && typeof value === "object" && "$in" in (value as Record<string, unknown>)) {
        const list = (value as { $in: unknown[] }).$in;
        return { $in: Array.isArray(list) ? list.map(cast) : list };
    }

    return cast(value);
};

/** "a,b,c" becomes { $in: [a, b, c] } so the sidebar can multi-select. */
const toListFilter = (value: unknown): unknown => {
    const ids = String(value)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

    return ids.length > 1 ? { $in: ids } : ids[0];
};

/**
 * Turns the raw query string into a mongo filter.
 * Unknown keys are dropped later by `strictQuery`.
 *
 * A keyword is matched word by word: each word has to appear in the name, the
 * description, or name the product's category or brand, so "شنطه جلد" finds
 * the leather bags and typing more words narrows the list instead of emptying
 * it. `keywordRefs` carries the category and brand ids whose own names matched
 * the same words — resolved by the caller, because that needs a query.
 */
const buildFilter = (
    { keyword, minPrice, maxPrice, minRating, ...rest }: CatalogFilters,
    keywordRefs: { categoryIds: unknown[]; brandIds: unknown[] } = { categoryIds: [], brandIds: [] }
): FilterQuery<IProduct> => {
    const filter: Record<string, unknown> = { ...rest };

    /* A draft never reaches a public listing, whatever the query string says. */
    delete filter.isPublished;
    filter.isPublished = { $ne: false };

    (["category", "subCategory", "brand"] as const).forEach((field) => {
        if (filter[field]) filter[field] = toObjectIds(toListFilter(filter[field]));
    });

    if (keyword) {
        const patterns = buildKeywordPatterns(keyword);

        if (patterns.length) {
            filter.$and = patterns.map((pattern) => ({
                $or: [
                    { name: { $regex: pattern } },
                    { description: { $regex: pattern } },
                    ...(keywordRefs.categoryIds.length
                        ? [{ category: { $in: keywordRefs.categoryIds } }]
                        : []),
                    ...(keywordRefs.brandIds.length
                        ? [{ brand: { $in: keywordRefs.brandIds } }]
                        : []),
                ],
            }));
        }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
        /*
         * The slider speaks the price on the card, which is the price after
         * the discount. Filtering the list price instead would hide a 1,520
         * piece from a "up to 1,600" range because its list price is 1,900.
         * Mongo can only compare a computed price through $expr.
         */
        const effectivePrice = {
            $multiply: [
                "$price",
                { $divide: [{ $subtract: [100, { $ifNull: ["$discount", 0] }] }, 100] },
            ],
        };

        const bounds = [];
        if (minPrice !== undefined) bounds.push({ $gte: [effectivePrice, Number(minPrice)] });
        if (maxPrice !== undefined) bounds.push({ $lte: [effectivePrice, Number(maxPrice)] });
        filter.$expr = bounds.length > 1 ? { $and: bounds } : bounds[0];
    }

    if (minRating !== undefined) {
        filter.averageRating = { $gte: Number(minRating) };
    }

    return filter as FilterQuery<IProduct>;
};

export interface CreateProductInput {
    body: Record<string, unknown>;
    files: UploadedFiles;
    userId: ObjectIdLike;
}

const createProduct = async ({
    body,
    files,
    userId,
}: CreateProductInput): Promise<ProductDocument> => {
    const defaultImageFile = files?.defaultImage?.[0];
    if (!defaultImageFile) {
        throw AppError.badRequest("product Images is required");
    }

    const cloudFolder = nanoid();
    const folder = buildFolder(CLOUD_FOLDER, cloudFolder);

    const images = [];
    for (const file of extractSubImages(files)) {
        images.push(await uploadToFolder(file.path, folder));
    }

    const defaultImage = await uploadToFolder(defaultImageFile.path, folder);

    return productRepository.create({
        ...body,
        cloudFolder,
        createdBy: userId,
        images,
        defaultImage,
    }) as Promise<ProductDocument>;
};

export interface UpdateProductInput {
    productId: ObjectIdLike;
    userId: ObjectIdLike;
    body: Record<string, unknown>;
    files: UploadedFiles;
}

const updateProduct = async ({
    productId,
    userId,
    body,
    files,
}: UpdateProductInput): Promise<ProductDocument> => {
    const product = await productRepository.findById(productId);
    if (!product) throw AppError.notFound("product is not found");

    if (userId.toString() !== product.createdBy.toString()) {
        throw AppError.forbidden("not authorized");
    }

    UPDATABLE_FIELDS.forEach((field) => {
        if (body?.[field] !== undefined) {
            (product as unknown as Record<string, unknown>)[field] = body[field];
        }
    });

    if (!product.cloudFolder) product.cloudFolder = nanoid();
    const folder = buildFolder(CLOUD_FOLDER, product.cloudFolder);

    const defaultImageFile = files?.defaultImage?.[0];
    if (defaultImageFile) {
        const previousId = product.defaultImage?.id;
        product.defaultImage = await uploadToFolder(defaultImageFile.path, folder);
        if (previousId) await destroyFile(previousId);
    }

    const subImageFiles = extractSubImages(files);
    if (subImageFiles.length) {
        const previousIds = (product.images ?? []).map((image) => image.id);

        const uploaded = [];
        for (const file of subImageFiles) {
            uploaded.push(await uploadToFolder(file.path, folder));
        }
        product.images = uploaded;

        if (previousIds.length) await destroyFiles(previousIds);
    }

    /*
     * Images by URL: the shop has no image-host key, so the admin points a
     * product at a file that is already hosted instead of uploading one. A
     * file upload always wins, because it is the more deliberate act.
     */
    const defaultImageUrl = body?.defaultImageUrl;
    if (!defaultImageFile && typeof defaultImageUrl === "string" && defaultImageUrl) {
        product.defaultImage = { id: `external:${nanoid()}`, url: defaultImageUrl };
    }

    const imagesUrls = body?.imagesUrls;
    if (!subImageFiles.length && Array.isArray(imagesUrls) && imagesUrls.length) {
        product.images = (imagesUrls as string[]).map((url) => ({
            id: `external:${nanoid()}`,
            url,
        }));
    }

    await product.save();
    return product;
};

const deleteProduct = async ({
    productId,
    userId,
}: {
    productId: ObjectIdLike;
    userId: ObjectIdLike;
}): Promise<boolean> => {
    const product = await productRepository.findById(productId);
    if (!product) throw AppError.badRequest("product is not found");

    if (userId.toString() !== product.createdBy.toString()) {
        throw AppError.badRequest("not authorized");
    }

    const imageIds = (product.images ?? []).map((image) => image.id);
    if (product.defaultImage?.id) imageIds.push(product.defaultImage.id);

    if (imageIds.length) await destroyFiles(imageIds);
    if (product.cloudFolder) {
        await destroyFolder(buildFolder(CLOUD_FOLDER, product.cloudFolder));
    }

    await productRepository.findByIdAndDelete(productId);
    // orphan reviews would keep pointing at a product that no longer exists
    await reviewRepository.deleteByProduct(productId);

    return true;
};

const listProductsByCategory = async (categoryId: ObjectIdLike) => {
    const category = await categoryRepository.findById(categoryId);
    if (!category) throw AppError.notFound("Category Not Found");

    return productRepository.findByCategory(categoryId);
};

export interface ProductListResult {
    /** Hydrated documents for a plain find; plain rows for the price order. */
    products: IProduct[];
    meta: PageMeta;
}

/**
 * The sorts the public listing accepts.
 *
 * `sort` arrives from the query string, so it is matched against this list
 * instead of being handed to mongoose: an unknown value falls back to newest
 * rather than sorting the catalogue by a field nobody asked for. The rating
 * order carries tie-breakers, because every product of a shop without reviews
 * shares a rating of zero and the order was otherwise whatever Mongo returned.
 */
const SORTS: Record<string, string> = {
    "-createdAt": "-createdAt",
    createdAt: "createdAt",
    price: "price",
    "-price": "-price",
    "-averageRating": "-averageRating -soldItems -createdAt",
};

const resolveSort = (sort: unknown): string => SORTS[String(sort ?? "")] ?? SORTS["-createdAt"];

/**
 * Paginated catalogue listing.
 * Supported query params: page, limit, fields, sort,
 * keyword, minPrice, maxPrice, minRating + any schema field.
 */
const listProducts = async ({
    page,
    limit,
    fields,
    sort,
    ...query
}: CatalogFilters = {}): Promise<ProductListResult> => {
    const patterns = query.keyword ? buildKeywordPatterns(String(query.keyword)) : [];

    /* "حقائب" and "جلو" are categories and brands, not product names, so the
       words are checked against those two collections as well. */
    const [categoryIds, brandIds] = patterns.length
        ? await Promise.all([
              categoryRepository.findIdsMatchingName(patterns),
              brandRepository.findIdsMatchingName(patterns),
          ])
        : [[], []];

    const filter = buildFilter(query, { categoryIds, brandIds });
    const pageNumber = resolvePage(page);
    const pageSize = resolvePageSize(limit, env.pagination.productsPerPage);

    const [products, total] = await Promise.all([
        sort === "price" || sort === "-price"
            ? productRepository.findByEffectivePrice({
                  filter,
                  page: pageNumber,
                  limit: pageSize,
                  direction: sort === "price" ? 1 : -1,
              })
            : productRepository.findWithQueryOptions({
                  filter,
                  page,
                  limit,
                  fields,
                  sort: resolveSort(sort),
              }),
        productRepository.countDocuments(filter),
    ]);

    return { products, meta: buildPageMeta(pageNumber, pageSize, total) };
};

const getProduct = async (productId: ObjectIdLike): Promise<ProductDocument> => {
    const product = await productRepository.findByIdWithReviews(productId);
    if (!product) throw AppError.notFound("Product not found");
    if (product.isPublished === false) throw AppError.notFound("Product not found");
    return product;
};

export const productService = {
    createProduct,
    updateProduct,
    deleteProduct,
    listProducts,
    listProductsByCategory,
    getProduct,
};
