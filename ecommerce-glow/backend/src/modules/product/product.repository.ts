import type { FilterQuery } from "mongoose";
import { BaseRepository } from "../../shared/baseRepository.js";
import type { ObjectIdLike } from "../../shared/types.js";
import { Product, type IProduct, type ProductDocument , type ProductQueryHelpers, type IProductMethods, type IProductVirtuals } from "./product.model.js";

export interface CatalogQuery {
    filter?: FilterQuery<IProduct>;
    page?: unknown;
    limit?: unknown;
    fields?: unknown;
    sort?: unknown;
}

class ProductRepository extends BaseRepository<IProduct, ProductQueryHelpers, IProductMethods, IProductVirtuals> {
    constructor() {
        super(Product);
    }

    findByCategory(categoryId: ObjectIdLike) {
        return this.find({ category: categoryId });
    }

    findByIdWithReviews(productId: ObjectIdLike) {
        return this.findById(productId, {
            populate: {
                path: "reviews",
                options: { sort: { createdAt: -1 }, limit: 5 },
                populate: { path: "userId", select: "userName profileImage" },
            },
        });
    }

    /** Best sellers for the admin dashboard. */
    findTopSelling(limit = 5) {
        return this.find(
            { soldItems: { $gt: 0 } },
            {
                sort: { soldItems: -1 },
                limit,
                select: "name price soldItems defaultImage averageRating",
            }
        );
    }

    /**
     * Applies the filter / pagination / projection / sort query helpers
     * declared on the product schema.
     */
    findWithQueryOptions({ filter = {}, page, limit, fields, sort }: CatalogQuery = {}) {
        return Product.find(filter)
            .paginate(page, limit)
            .customSelect(fields)
            .sort(sort as string) as unknown as Promise<ProductDocument[]>;
    }

    /**
     * One page of the catalogue ordered by the price the shopper actually
     * pays.
     *
     * The card shows the discounted price, so ordering by the list price puts
     * a 288 EGP piece below a 290 EGP one and looks broken. The discounted
     * price is a percentage off a stored number, which Mongo can only sort by
     * after computing it, and that means an aggregation rather than a find.
     */
    findByEffectivePrice({
        filter,
        page,
        limit,
        direction,
    }: {
        filter: FilterQuery<IProduct>;
        page: number;
        limit: number;
        direction: 1 | -1;
    }) {
        return Product.aggregate<IProduct>([
            { $match: filter },
            {
                $addFields: {
                    effectivePrice: {
                        $round: [
                            {
                                $multiply: [
                                    "$price",
                                    {
                                        $divide: [
                                            { $subtract: [100, { $ifNull: ["$discount", 0] }] },
                                            100,
                                        ],
                                    },
                                ],
                            },
                            2,
                        ],
                    },
                },
            },
            /* _id breaks ties, so two equal prices keep one stable order
               instead of swapping between pages. */
            { $sort: { effectivePrice: direction, _id: 1 } },
            { $skip: Math.max(0, (page - 1) * limit) },
            { $limit: limit },
            { $project: { effectivePrice: 0 } },
        ]);
    }

    /** Product count grouped by a reference field — used by the filter sidebar. */
    async countGroupedBy(field: "category" | "brand" | "subCategory"): Promise<Record<string, number>> {
        const rows = await Product.aggregate<{ _id: unknown; count: number }>([
            { $match: { [field]: { $ne: null } } },
            { $group: { _id: `$${field}`, count: { $sum: 1 } } },
        ]);

        return rows.reduce<Record<string, number>>(
            (acc, row) => ({ ...acc, [String(row._id)]: row.count }),
            {}
        );
    }

    /**
     * Takes stock only if there is enough, in one atomic operation.
     *
     * The previous version was an unconditional `$inc`, which two concurrent
     * checkouts could both apply after both had passed a separate availability
     * check — overselling, and pushing `availableItems` negative. Putting the
     * quantity condition inside the update means the database arbitrates, and
     * the loser gets `null` instead of a silent oversell.
     *
     * @returns the updated product, or null when stock was insufficient.
     */
    decreaseStock(productId: ObjectIdLike, quantity: number) {
        return this.model.findOneAndUpdate(
            { _id: productId, availableItems: { $gte: quantity } } as never,
            { $inc: { availableItems: -quantity, soldItems: quantity } },
            { new: true }
        );
    }

    increaseStock(productId: ObjectIdLike, quantity: number) {
        return this.findByIdAndUpdate(productId, {
            $inc: { availableItems: quantity, soldItems: -quantity },
        });
    }
}

export const productRepository = new ProductRepository();
