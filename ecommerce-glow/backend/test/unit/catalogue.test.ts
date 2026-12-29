import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { Brand } from "../../src/modules/brand/brand.model.js";
import { Category } from "../../src/modules/category/category.model.js";
import { Product } from "../../src/modules/product/product.model.js";
import { productService } from "../../src/modules/product/product.service.js";

/**
 * The catalogue listing as a shopper meets it.
 *
 * Two things broke here in production: a keyword had to match the catalogue's
 * exact orthography ("شنطه" found nothing, the data says "شنطة"), and a price
 * order sorted by the pre-discount price while every card showed the
 * post-discount one. Both are query behaviour, so they are tested against a
 * real database rather than a mock.
 */

interface SeedOptions {
    name: string;
    price: number;
    discount?: number;
    description?: string;
    category?: mongoose.Types.ObjectId;
    brand?: mongoose.Types.ObjectId;
}

const seed = async (options: SeedOptions) =>
    Product.create({
        name: options.name,
        description: options.description ?? "قطعة من كتالوج جلو",
        price: options.price,
        discount: options.discount ?? 0,
        availableItems: 10,
        cloudFolder: "test",
        defaultImage: { url: "http://x/y.png", id: "y" },
        createdBy: new mongoose.Types.ObjectId(),
        ...(options.category ? { category: options.category } : {}),
        ...(options.brand ? { brand: options.brand } : {}),
    });

const names = async (query: Parameters<typeof productService.listProducts>[0]) => {
    const { products } = await productService.listProducts({ limit: 20, ...query });
    return products.map((product) => product.name);
};

describe("catalogue search", () => {
    it("finds a word typed with ه where the data has ة", async () => {
        await seed({ name: "شنطة جلد أسود بسحاب جانبي", price: 3250 });
        await seed({ name: "شمعة عمودية بيضاء", price: 420 });

        expect(await names({ keyword: "شنطه" })).toEqual(["شنطة جلد أسود بسحاب جانبي"]);
    });

    it("finds a word typed without the hamza", async () => {
        await seed({ name: "شنطة جلد أسود بسحاب جانبي", price: 3250 });
        await seed({ name: "أحمر شفاه مطفي", price: 380 });

        expect(await names({ keyword: "اسود" })).toEqual(["شنطة جلد أسود بسحاب جانبي"]);
        expect(await names({ keyword: "احمر" })).toEqual(["أحمر شفاه مطفي"]);
    });

    it("matches the category name, not only the product name", async () => {
        const bags = await Category.create({
            name: "حقائب",
            slug: "bags",
            image: { id: "bags", url: "http://x/bags.png" },
            createdBy: new mongoose.Types.ObjectId(),
        });
        const makeup = await Category.create({
            name: "مكياج",
            slug: "makeup",
            image: { id: "makeup", url: "http://x/makeup.png" },
            createdBy: new mongoose.Types.ObjectId(),
        });
        await seed({ name: "شنطة قش بمقبض دائري", price: 1250, category: bags._id });
        await seed({ name: "باليت ظلال", price: 720, category: makeup._id });

        expect(await names({ keyword: "حقائب" })).toEqual(["شنطة قش بمقبض دائري"]);
    });

    it("matches the brand name", async () => {
        const glow = await Brand.create({
            name: "جلو",
            slug: "glow",
            image: { id: "glow", url: "http://x/glow.png" },
            createdBy: new mongoose.Types.ObjectId(),
        });
        await seed({ name: "كريم نهاري مرطب", price: 680, brand: glow._id });

        expect(await names({ keyword: "جلو" })).toEqual(["كريم نهاري مرطب"]);
    });

    it("narrows with every word instead of emptying the list", async () => {
        await seed({ name: "شنطة جلد أسود بسحاب جانبي", price: 3250 });
        await seed({ name: "شنطة قش بمقبض دائري", price: 1250 });

        expect(await names({ keyword: "شنطة جلد" })).toEqual(["شنطة جلد أسود بسحاب جانبي"]);
        expect(await names({ keyword: "شنطة" })).toHaveLength(2);
    });

    it("survives a keyword full of regex characters", async () => {
        await seed({ name: "شنطة جلد أسود بسحاب جانبي", price: 3250 });

        await expect(names({ keyword: "a(" })).resolves.toEqual([]);
        await expect(names({ keyword: ".*" })).resolves.toEqual([]);
    });
});

describe("catalogue price order", () => {
    it("orders by the price the card shows, not the list price", async () => {
        /* 288 after the discount, which is cheaper than 290 and dearer than
           260 — the order the old list-price sort got wrong. */
        await seed({ name: "أربع درجات طلاء أظافر", price: 320, discount: 10 });
        await seed({ name: "شمعة لافندر صغيرة", price: 290 });
        await seed({ name: "بخور عود في طاسة", price: 260 });

        expect(await names({ sort: "price" })).toEqual([
            "بخور عود في طاسة",
            "أربع درجات طلاء أظافر",
            "شمعة لافندر صغيرة",
        ]);

        expect(await names({ sort: "-price" })).toEqual([
            "شمعة لافندر صغيرة",
            "أربع درجات طلاء أظافر",
            "بخور عود في طاسة",
        ]);
    });

    it("keeps the pieces when a category and a price order are combined", async () => {
        const bags = await Category.create({
            name: "حقائب",
            slug: "bags",
            image: { id: "bags", url: "http://x/bags.png" },
            createdBy: new mongoose.Types.ObjectId(),
        });
        await seed({ name: "شنطة قش", price: 1250, category: bags._id });
        await seed({ name: "زيت أظافر", price: 150 });

        /* The price order runs as an aggregation, which does not cast the
           string id the query string carries; the list came back empty. */
        const { products, meta } = await productService.listProducts({
            category: String(bags._id),
            sort: "price",
            limit: 20,
        });

        expect(meta.total).toBe(1);
        expect(products.map((product) => product.name)).toEqual(["شنطة قش"]);
    });

    it("filters on the price the card shows, discount included", async () => {
        await seed({ name: "شنطة قش", price: 1250 });
        await seed({ name: "زيت أظافر", price: 150 });
        /* 1,900 list, 1,520 paid: inside a 1,600 ceiling only after the discount. */
        await seed({ name: "عطر عنبر", price: 1900, discount: 20 });

        /* Ordered by the paid price, so the order is not left to ties. */
        expect(await names({ maxPrice: 1600, sort: "price" })).toEqual([
            "زيت أظافر",
            "شنطة قش",
            "عطر عنبر",
        ]);
        expect(await names({ minPrice: 1300, maxPrice: 2000, sort: "price" })).toEqual([
            "عطر عنبر",
        ]);
    });
});
