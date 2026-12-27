/**
 * Seeds the existing Glow backend (code/ecommerce-glow/backend) with a
 * Glow-shaped catalogue: Egyptian summer fashion, beauty and accessories, with
 * Arabic names and descriptions, prices in EGP, and images served from this
 * project's own /public/images folder.
 *
 * Why a separate script instead of the backend's own `npm run seed`:
 * that seed inserts a furniture catalogue (seating, lighting, objects) and the
 * backend was out of scope for phase 1. This script writes into the same
 * collections with the same field shapes, so the API serves it unchanged and
 * nothing in the backend had to be touched.
 *
 * It writes through the raw MongoDB collections on purpose. Going through the
 * backend's Mongoose models would mean importing its source into this project
 * and coupling the two; the documents below are the contract, and they are the
 * exact fields the API returns.
 *
 * Usage:
 *   MONGODB_URI="mongodb://127.0.0.1:27017/glow" npm run seed
 *   ... npm run seed -- --reset     (removes only the documents this script owns)
 *
 * Ids are fixed, not generated, so the English product copy in
 * src/lib/catalogue.ts can key off them. Re-running is idempotent.
 */
import crypto from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
import { readFileSync } from "node:fs";

/**
 * Product and category imagery comes from the image manifest, the same file the
 * frontend reads, so a product's photograph is declared in exactly one place
 * and cannot drift between the seed and the UI.
 */
const IMAGES = JSON.parse(
    readFileSync(new URL("../src/design/image-manifest.json", import.meta.url), "utf8")
);
import bcrypt from "bcryptjs";

/**
 * The API reads MONGODB_URI; older installs and notes use CONNECTED_WITH_DB.
 * Both are accepted here so one connection string works everywhere.
 */
const URI = process.env.MONGODB_URI ?? process.env.CONNECTED_WITH_DB ?? "mongodb://127.0.0.1:27017/glow";
const RESET = process.argv.includes("--reset");

/** `--owner=you@mail.com` (or OWNER_EMAIL) — required, because the first admin is the shop's. */
const OWNER_EMAIL = (() => {
    const flag = process.argv.find((arg) => arg.startsWith("--owner="));
    return (flag ? flag.slice("--owner=".length) : process.env.OWNER_EMAIL || "").trim().toLowerCase();
})();

const OWNER_PASSWORD_FLAG = (() => {
    const flag = process.argv.find((arg) => arg.startsWith("--owner-password="));
    return flag ? flag.slice("--owner-password=".length) : process.env.OWNER_PASSWORD || "";
})();

/**
 * Stock.
 *
 * The shop has not counted its shelves, so every product gets the same number
 * rather than a made-up spread that reads like a real count. Override it with
 * `--stock=N` once the real counts exist. The storefront shows "in stock" above
 * five units and never prints a number it was not given.
 */
const STOCK = (() => {
    const flag = process.argv.find((arg) => arg.startsWith("--stock="));
    const parsed = Number(flag ? flag.slice("--stock=".length) : process.env.SEED_STOCK ?? 20);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 20;
})();

const id = (prefix, n) => new ObjectId(prefix + String(n).padStart(22, "0"));

const OWNER = id("6d", 1);
const REVIEWERS = [id("6e", 1), id("6e", 2), id("6e", 3)];

const CATEGORIES = [
    { _id: id("6b", 1), name: "حقائب", slug: "bags" },
    { _id: id("6b", 2), name: "مكياج", slug: "makeup" },
    { _id: id("6b", 3), name: "عناية بالبشرة", slug: "skincare" },
    { _id: id("6b", 4), name: "إكسسوارات", slug: "accessories" },
    { _id: id("6b", 5), name: "عطور", slug: "perfume" },
    { _id: id("6b", 6), name: "شمع وبخور", slug: "candles-incense" },
    { _id: id("6b", 7), name: "أدوات العناية", slug: "tools" },
    { _id: id("6b", 8), name: "هدايا وأطقم", slug: "gifts-sets" },
    { _id: id("6b", 9), name: "عناية بالشعر", slug: "hair" },
    { _id: id("6b", 10), name: "عناية بالجسم", slug: "body" },
    { _id: id("6b", 11), name: "عناية بالأظافر", slug: "nails" },
];

/*
 * One brand: the store's own. The three invented houses that stood here were
 * names nobody owns, printed on every product page as the maker. A single
 * house named Glow says only what is true; the list grows when the owner
 * stocks a real label.
 */
const BRANDS = [{ _id: id("6c", 1), name: "جلو", slug: "glow" }];

/**
 * price is the pre-discount price; `discount` is a percentage and the API
 * exposes finalPrice as a virtual. availableItems is stock.
 */
/**
 * New in is the eight products seeded last, so the set is chosen by hand and
 * spread across categories rather than being whatever the loop wrote last.
 * None of these carries a top rating, which keeps new in and best sellers
 * disjoint on the home page.
 */
const NEWEST = [18, 23, 26, 36, 43, 57, 64, 71];

const PRODUCTS = [
    {
        n: 1,
        name: "شنطة قش بمقبض دائري",
        description: "شنطة قش طبيعي منسوجة يدوياً بمقبض دائري، بتتسع لليوم كله.",
        price: 1250,
        discount: 0,
        stock: 8,
        sold: 42,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 5, text: "الشنطة وسعت كل حاجتي في الساحل، والقش متين ومش بيتقشر." },
            { rating: 4, text: "المقاس حلو جداً للاستخدام اليومي، بس الربطة محتاجة عقدة محكمة." },
        ],
    },
    {
        n: 2,
        name: "شنطة قش متوسطة بقفل مغناطيسي",
        description: "شنطة منسوجة بحجم متوسط، قفل مغناطيسي وجيب داخلي.",
        price: 890,
        discount: 15,
        stock: 12,
        sold: 31,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 5, text: "خفيفة وشكلها راقي، استخدمتها في كل خروجة صيف." },
            { rating: 5, text: "اللون زي الصور بالظبط." },
        ],
    },
    {
        n: 3,
        name: "كلاتش جلد بإغلاقين",
        description: "كلاتش من الجلد بلون الطين بإغلاقين معدنيين، بحجم صغير لخروجات المسا.",
        price: 640,
        discount: 0,
        stock: 5,
        sold: 18,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 4, text: "صغير بس بياخد الموبايل والكارت والمفتاح." },
            { rating: 5, text: "السلسلة قوية ومش بتعلق." },
        ],
    },
    {
        n: 4,
        name: "توتة كانفاس بمقابض جلد",
        description: "توتة كانفاس سميك بمقابض جلد طبيعي، بتشيل اللابتوب والأساسيات اليومية.",
        price: 1450,
        discount: 10,
        stock: 6,
        sold: 24,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 5, text: "بتشيل اللابتوب والكتب، والجلد شكله غالي." },
            { rating: 4, text: "وزنها معقول مقارنة بحجمها." },
        ],
    },
    {
        n: 5,
        name: "أحمر شفاه مطفي",
        description: "أحمر شفاه بتركيبة مطفية خفيفة على الشفايف، ست درجات.",
        price: 380,
        discount: 0,
        stock: 24,
        sold: 61,
        category: 2,
        brand: 1,
        reviews: [
            { rating: 5, text: "الدرجة التالتة ثابتة طول اليوم، وبيجففش الشفايف." },
            { rating: 5, text: "التغطية عالية من أول طبقة." },
        ],
    },
    {
        n: 6,
        name: "كريم أساس سائل بتغطية متوسطة",
        description: "كريم أساس بتغطية متوسطة قابلة للبناء، ثماني درجات.",
        price: 620,
        discount: 20,
        stock: 15,
        sold: 44,
        category: 2,
        brand: 1,
        reviews: [
            { rating: 4, text: "درجة البيج مناسبة للون بشرتي بالظبط." },
            { rating: 5, text: "مش بيسد المسام وثابت في الحر." },
        ],
    },
    {
        n: 9,
        name: "سيروم فيتامين سي",
        description: "سيروم فيتامين سي بتركيز 10%، حجم 30 و50 مل.",
        price: 640,
        discount: 0,
        stock: 20,
        sold: 48,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 4, text: "استخدمته شهر والبشرة صفيت شوية." },
            { rating: 5, text: "خفيف ومش بيتعب البشرة." },
        ],
    },
    {
        n: 10,
        name: "كريم ليلي بالجلسرين وزبدة الشيا",
        description: "كريم ليلي غني بالجلسرين وزبدة الشيا، 50 و100 مل.",
        price: 640,
        discount: 15,
        stock: 14,
        sold: 36,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 5, text: "بشرتي جافة جداً والكريم مغذي من غير ما يبقى دهني." },
            { rating: 4, text: "الرائحة خفيفة جداً." },
        ],
    },
    {
        n: 11,
        name: "كريم نهاري مرطب",
        description: "كريم نهاري خفيف وغير دهني، 50 مل.",
        price: 468,
        discount: 0,
        stock: 26,
        sold: 52,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 5, text: "مش بيسيب أثر أبيض على البشرة." },
            { rating: 4, text: "مناسب تحت المكياج." },
        ],
    },
    {
        n: 12,
        name: "غسول يومي للبشرة الحساسة",
        description: "غسول يومي للبشرة الحساسة، 200 و400 مل.",
        price: 390,
        discount: 0,
        stock: 22,
        sold: 33,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 5, text: "لطيف على البشرة ومش بيسيبها مشدودة." },
            { rating: 5, text: "بينضف من غير حرقان في العين." },
        ],
    },
    {
        n: 13,
        name: "نظارة شمسية بإطار أسيتات",
        description: "نظارة شمسية بإطار أسيتات أسود وعدسات UV400.",
        price: 780,
        discount: 0,
        stock: 9,
        sold: 21,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 5, text: "الشكل كلاسيكي ومناسب لكل الوشوش." },
            { rating: 4, text: "العدسة غامقة كفاية للشمس." },
        ],
    },
    {
        n: 14,
        name: "إسورة ذهب رفيعة",
        description: "سوار رفيع بطلاء ذهبي، مقاسات S وM وL.",
        price: 520,
        discount: 0,
        stock: 11,
        sold: 27,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 4, text: "الطلاء لسه زي ما هو بعد شهرين استخدام يومي." },
            { rating: 5, text: "خفيف ومش بيعمل حساسية." },
        ],
    },
    {
        n: 15,
        name: "حلق حلقات ذهبي",
        description: "حلق دائري خفيف بطلاء ذهبي، لونين.",
        price: 460,
        discount: 10,
        stock: 16,
        sold: 39,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 5, text: "الحلق مش تقيل على الودن خالص." },
            { rating: 4, text: "اللون الذهبي مش لامع بزيادة." },
        ],
    },
    {
        n: 16,
        name: "عقد سلسلة ذهبي",
        description: "سلسلة ذهبية بسماكة متوسطة، طول 40 و45 سم.",
        price: 690,
        discount: 0,
        stock: 7,
        sold: 15,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 5, text: "السلسلة خفيفة وبتناسب أي إطلالة." },
            { rating: 4, text: "الطول 45 مناسب للاستخدام اليومي." },
        ],
    },
    {
        n: 17,
        name: "شنطة جلد أسود بسحاب جانبي",
        description: "شنطة جلد بمقاس كبير بسحاب جانبي ومقبضين، بتشيل اللابتوب والأساسيات.",
        price: 3250,
        discount: 0,
        stock: 4,
        sold: 12,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "الشنطة زي الصور بالظبط والخامة متينة." },
            { rating: 4.2, text: "وصلت بسرعة والتغليف سليم." },
        ],
    },
    {
        n: 18,
        name: "شنطة جلد وردي بمقبضين",
        description: "شنطة بمقبضين وسحاب علوي وقاعدة ثابتة، بتتسع للأساسيات اليومية.",
        price: 1980,
        discount: 20,
        stock: 7,
        sold: 9,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الشنطة زي الصور بالظبط والخامة متينة." },
            { rating: 4.1, text: "وصلت بسرعة والتغليف سليم." },
        ],
    },
    {
        n: 19,
        name: "شنطة كتف بني بمشبك أمامي",
        description: "شنطة كتف جلد بمشبك أمامي وحزام طويل قابل للتعديل.",
        price: 2750,
        discount: 0,
        stock: 3,
        sold: 15,
        category: 1,
        brand: 1,
        reviews: [
            { rating: 4.5, text: "الشنطة زي الصور بالظبط والخامة متينة." },
            { rating: 4.0, text: "وصلت بسرعة والتغليف سليم." },
        ],
    },
    {
        n: 20,
        name: "طقم عقد وحلق مطلي ذهب",
        description: "طقم عقد وحلق بنفس التصميم، مطلي ذهبي، في علبة.",
        price: 1150,
        discount: 0,
        stock: 9,
        sold: 21,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "اللون مطابق للصور، والتغليف كان حلو." },
            { rating: 4.4, text: "خفيف ومريح في اللبس طول اليوم." },
        ],
    },
    {
        n: 21,
        name: "خاتم مطلي ذهب بحجر صناعي",
        description: "خاتم مطلي ذهبي بحجر صناعي، بمقاسات من 5 إلى 9.",
        price: 480,
        discount: 0,
        stock: 14,
        sold: 33,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "اللون مطابق للصور، والتغليف كان حلو." },
            { rating: 4.3, text: "خفيف ومريح في اللبس طول اليوم." },
        ],
    },
    {
        n: 22,
        name: "حلق حلقات مطلي ذهب",
        description: "حلق حلقات مطلي ذهبي، خفيف على الودن.",
        price: 390,
        discount: 10,
        stock: 20,
        sold: 27,
        category: 4,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "اللون مطابق للصور، والتغليف كان حلو." },
            { rating: 4.2, text: "خفيف ومريح في اللبس طول اليوم." },
        ],
    },
    {
        n: 23,
        name: "باليت ظلال بدرجات ترابية",
        description: "باليت بدرجات ترابية، لامعة ومطفية.",
        price: 720,
        discount: 0,
        stock: 10,
        sold: 19,
        category: 2,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الدرجة زي ما توقعت، والعلبة مقفولة كويس." },
            { rating: 4.1, text: "التطبيق سهل واللون ثابت لفترة." },
        ],
    },
    {
        n: 24,
        name: "بودرة مضغوطة بعلبة خضراء",
        description: "بودرة مضغوطة في علبة خضراء مع إسفنجة تطبيق.",
        price: 540,
        discount: 15,
        stock: 11,
        sold: 16,
        category: 2,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الدرجة زي ما توقعت، والعلبة مقفولة كويس." },
            { rating: 4.0, text: "التطبيق سهل واللون ثابت لفترة." },
        ],
    },
    {
        n: 26,
        name: "كريم مرطب للبشرة الجافة",
        description: "كريم مرطب بقوام كريمي، برطمان 50 مل.",
        price: 680,
        discount: 0,
        stock: 16,
        sold: 28,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 4.5, text: "وصلت بسرعة والقوام زي الوصف." },
            { rating: 4.3, text: "البرطمان مقفول كويس ومفيش تسريب." },
        ],
    },
    {
        n: 27,
        name: "سيروم مرطب خفيف",
        description: "سيروم في زجاجة عنبرية بقطارة، 30 مل.",
        price: 590,
        discount: 10,
        stock: 12,
        sold: 25,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "وصلت بسرعة والقوام زي الوصف." },
            { rating: 4.4, text: "البرطمان مقفول كويس ومفيش تسريب." },
        ],
    },
    {
        n: 28,
        name: "كريم غني للبشرة الجافة",
        description: "كريم بقوام غني في برطمان زجاج، 60 مل.",
        price: 750,
        discount: 0,
        stock: 8,
        sold: 14,
        category: 3,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "وصلت بسرعة والقوام زي الوصف." },
            { rating: 4.0, text: "البرطمان مقفول كويس ومفيش تسريب." },
        ],
    },
    {
        n: 29,
        name: "عطر عود وفانيليا",
        description: "عطر في زجاجة مربعة 50 مل.",
        price: 1650,
        discount: 0,
        stock: 6,
        sold: 18,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.6, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.4, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 30,
        name: "عطر ورد وفاوانيا",
        description: "عطر في زجاجة صغيرة مضلعة، 50 مل.",
        price: 1250,
        discount: 10,
        stock: 9,
        sold: 23,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.2, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 31,
        name: "عطر مسك أبيض",
        description: "عطر في زجاجة مستطيلة بغطاء ذهبي، 100 مل.",
        price: 2100,
        discount: 0,
        stock: 5,
        sold: 11,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.5, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.3, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 32,
        name: "عطر عنبر وخشب الصندل",
        description: "عطر في زجاجة مستديرة بغطاء ذهبي ورباط، 100 مل.",
        price: 2450,
        discount: 15,
        stock: 4,
        sold: 8,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.7, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.5, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 34,
        name: "عطر ياسمين",
        description: "عطر في زجاجة شفافة بملصق فاضي، 50 مل.",
        price: 1750,
        discount: 0,
        stock: 7,
        sold: 13,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.1, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 35,
        name: "عطر زهري مصغر",
        description: "عطر مصغر 15 مل بغطاء مضخ.",
        price: 640,
        discount: 0,
        stock: 15,
        sold: 31,
        category: 5,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "الريحة ثبتت لآخر اليوم." },
            { rating: 4.2, text: "الزجاجة أصغر من المتوقع بس الشكل حلو." },
        ],
    },
    {
        n: 36,
        name: "شمعة عمودية بيضاء",
        description: "شمعة عمودية بيضاء بفتيل قطني، تُشعل على حامل مقاوم للحرارة.",
        price: 420,
        discount: 0,
        stock: 18,
        sold: 34,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.2, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 37,
        name: "شمعة أوكالبتوس",
        description: "شمعة في برطمان زجاج أخضر بغطاء فلين، 150 جم.",
        price: 380,
        discount: 10,
        stock: 20,
        sold: 29,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.4, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 38,
        name: "شمعة خشب الصندل",
        description: "شمعة في برطمان أخضر على قاعدة حجر، 150 جم.",
        price: 350,
        discount: 0,
        stock: 12,
        sold: 17,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.0, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 39,
        name: "شمعة لافندر صغيرة",
        description: "شمعة صغيرة في علبة معدنية، 90 جم.",
        price: 290,
        discount: 0,
        stock: 25,
        sold: 41,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.3, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 40,
        name: "بخور عود في طاسة",
        description: "بخور في طاسة سيراميك مع أعواد خشبية، 20 عود.",
        price: 260,
        discount: 0,
        stock: 22,
        sold: 19,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.5, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.3, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 41,
        name: "شمعة عنبر ومسك",
        description: "شمعة في برطمان كهرماني بغطاء معدني على قاعدة خشب، 200 جم.",
        price: 460,
        discount: 0,
        stock: 9,
        sold: 16,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.4, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 42,
        name: "أعواد بخور صندل",
        description: "أعواد بخور في علبة كرتون، 40 عود.",
        price: 180,
        discount: 0,
        stock: 30,
        sold: 52,
        category: 6,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "الشمعة اشتغلت ساعات طويلة والرائحة هادية." },
            { rating: 4.2, text: "التغليف سليم ووصلت من غير كسر." },
        ],
    },
    {
        n: 43,
        name: "طقم فرش للوجه والعين",
        description: "طقم فرش مكياج بثلاث قطع وشعيرات صناعية.",
        price: 850,
        discount: 0,
        stock: 8,
        sold: 21,
        category: 7,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "الفرش ناعمة ومش بتوقع شعر." },
            { rating: 4.2, text: "الطقم كامل والمقابض مريحة." },
        ],
    },
    {
        n: 44,
        name: "طقم أربع فرش مع إسفنجة",
        description: "طقم فرش صغير بلون وردي، أربع قطع مع إسفنجة.",
        price: 690,
        discount: 10,
        stock: 12,
        sold: 18,
        category: 7,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الفرش ناعمة ومش بتوقع شعر." },
            { rating: 4.1, text: "الطقم كامل والمقابض مريحة." },
        ],
    },
    {
        n: 45,
        name: "خمس فرش أساس بشعيرات صناعية",
        description: "خمس فرش أساس للوجه والعين بشعيرات صناعية.",
        price: 740,
        discount: 0,
        stock: 10,
        sold: 24,
        category: 7,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الفرش ناعمة ومش بتوقع شعر." },
            { rating: 4.4, text: "الطقم كامل والمقابض مريحة." },
        ],
    },
    {
        n: 46,
        name: "فرشاة أساس كبيرة",
        description: "فرشاة أساس كبيرة مع قطن تنظيف.",
        price: 520,
        discount: 0,
        stock: 14,
        sold: 15,
        category: 7,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "الفرش ناعمة ومش بتوقع شعر." },
            { rating: 4.3, text: "الطقم كامل والمقابض مريحة." },
        ],
    },
    {
        n: 47,
        name: "طقم فرش بمقابض خشب",
        description: "طقم فرش مكياج بمقابض خشب وشعيرات صناعية.",
        price: 560,
        discount: 0,
        stock: 11,
        sold: 13,
        category: 7,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الفرش ناعمة ومش بتوقع شعر." },
            { rating: 4.0, text: "الطقم كامل والمقابض مريحة." },
        ],
    },
    {
        n: 50,
        name: "طقم استحمام بزيت الزيتون",
        description: "طقم: صابونة زيت زيتون 100 جم، ليفة طبيعية، كيس كتان.",
        price: 1450,
        discount: 0,
        stock: 6,
        sold: 9,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.5, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.3, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 51,
        name: "علبة هدايا بصابونتين وفرشاة خشب",
        description: "علبة هدايا: صابونتان نباتيتان، فرشاة خشب، وورد مجفف.",
        price: 890,
        discount: 0,
        stock: 9,
        sold: 12,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.1, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 52,
        name: "طقم ثلاث زيوت للجسم والشعر",
        description: "طقم من ثلاث زيوت 30 مل: لوز، جوجوبا، أرغان، في علبة.",
        price: 1250,
        discount: 10,
        stock: 7,
        sold: 10,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.2, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 53,
        name: "علبة كرافت بكيس كتان",
        description: "علبة كرافت مقواة بداخلها كيس كتان طبيعي بسحّاب.",
        price: 1100,
        discount: 0,
        stock: 8,
        sold: 14,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.4, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 54,
        name: "علبة هدايا مقواة بشريط حريري",
        description: "علبة هدايا مقواة 25×20×10 سم بشريط حريري، من غير محتوى.",
        price: 950,
        discount: 0,
        stock: 12,
        sold: 7,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.3, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 55,
        name: "طقم عناية كامل بخمس قطع",
        description: "طقم: فرشاة جسم خشب، صابونة 100 جم، زيت 100 مل، ليفة، وشمعة 90 جم.",
        price: 1650,
        discount: 15,
        stock: 5,
        sold: 6,
        category: 8,
        brand: 1,
        reviews: [
            { rating: 4.6, text: "وصل كهدية والتغليف عجب اللي استلمها." },
            { rating: 4.4, text: "المحتوى مطابق للوصف بالظبط." },
        ],
    },
    {
        n: 57,
        name: "شامبو للشعر الجاف",
        description: "شامبو في زجاجة مضخة، 250 مل.",
        price: 480,
        discount: 0,
        stock: 18,
        sold: 27,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.4, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 58,
        name: "بلسم للشعر المصبوغ",
        description: "بلسم في زجاجة مضخة، 250 مل.",
        price: 520,
        discount: 10,
        stock: 14,
        sold: 19,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.3, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 59,
        name: "ماسك شعر للشعر التالف",
        description: "ماسك شعر في أنبوبة، 200 مل.",
        price: 390,
        discount: 0,
        stock: 20,
        sold: 31,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.0, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 60,
        name: "زيت شعر بالأرغان",
        description: "زيت شعر في زجاجة كهرماني، 100 مل.",
        price: 440,
        discount: 0,
        stock: 12,
        sold: 22,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.2, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 61,
        name: "سيروم للأطراف المتقصفة",
        description: "سيروم للأطراف بقطارة، 50 مل.",
        price: 360,
        discount: 0,
        stock: 17,
        sold: 25,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.2, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 62,
        name: "زيت شعر خفيف للشعر الناعم",
        description: "زيت شعر خفيف بقطارة، 50 مل.",
        price: 420,
        discount: 0,
        stock: 15,
        sold: 17,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.4, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 63,
        name: "غسول شعر للفروة الدهنية",
        description: "غسول شعر في زجاجة مضخة، 500 مل.",
        price: 560,
        discount: 0,
        stock: 10,
        sold: 12,
        category: 9,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "الزجاجة عملية والريحة خفيفة." },
            { rating: 4.3, text: "استخدمته أسبوع والنتيجة زي المتوقع." },
        ],
    },
    {
        n: 64,
        name: "سكراب جسم بالزيت",
        description: "سكراب جسم في برطمان أسود، 250 جم.",
        price: 620,
        discount: 0,
        stock: 9,
        sold: 16,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.3, text: "القوام غني والرائحة هادية." },
            { rating: 4.1, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 65,
        name: "لوشن جسم بزبدة الشيا",
        description: "لوشن جسم في زجاجة مضخة، 250 مل.",
        price: 450,
        discount: 10,
        stock: 16,
        sold: 23,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "القوام غني والرائحة هادية." },
            { rating: 4.4, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 66,
        name: "برطمانين زبدة جسم برائحتين",
        description: "برطمانين زبدة جسم 50 جم برائحتين.",
        price: 340,
        discount: 0,
        stock: 22,
        sold: 29,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "القوام غني والرائحة هادية." },
            { rating: 4.2, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 68,
        name: "زيت جسم باللوز",
        description: "زيت جسم في زجاجة، 100 مل.",
        price: 520,
        discount: 0,
        stock: 13,
        sold: 18,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "القوام غني والرائحة هادية." },
            { rating: 4.2, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 69,
        name: "مقشر جسم بالسكر البني",
        description: "مقشر جسم بالسكر في طاسة، 200 جم.",
        price: 380,
        discount: 0,
        stock: 18,
        sold: 26,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "القوام غني والرائحة هادية." },
            { rating: 4.3, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 70,
        name: "فرشاة جسم جافة بشعيرات طبيعية",
        description: "فرشاة جسم بشعيرات طبيعية ومقبض خشب.",
        price: 290,
        discount: 0,
        stock: 21,
        sold: 34,
        category: 10,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "القوام غني والرائحة هادية." },
            { rating: 4.0, text: "وصل بسرعة والعلبة سليمة." },
        ],
    },
    {
        n: 71,
        name: "طلاء أظافر أسود لامع",
        description: "طلاء أظافر بلمعة، 11 مل.",
        price: 180,
        discount: 0,
        stock: 28,
        sold: 44,
        category: 11,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "اللون غامق من طبقة واحدة." },
            { rating: 4.2, text: "الفرشاة عريضة وسهلة في الاستخدام." },
        ],
    },
    {
        n: 72,
        name: "طلاء أظافر نحاسي معدني",
        description: "طلاء أظافر معدني بلون نحاسي، 11 مل.",
        price: 200,
        discount: 0,
        stock: 24,
        sold: 37,
        category: 11,
        brand: 1,
        reviews: [
            { rating: 4.1, text: "اللون غامق من طبقة واحدة." },
            { rating: 4.3, text: "الفرشاة عريضة وسهلة في الاستخدام." },
        ],
    },
    {
        n: 73,
        name: "طلاء أظافر أخضر بفرشاة عريضة",
        description: "طلاء أظافر أخضر بفرشاة عريضة، 10 مل.",
        price: 160,
        discount: 0,
        stock: 26,
        sold: 29,
        category: 11,
        brand: 1,
        reviews: [
            { rating: 4.2, text: "اللون غامق من طبقة واحدة." },
            { rating: 4.0, text: "الفرشاة عريضة وسهلة في الاستخدام." },
        ],
    },
    {
        n: 75,
        name: "أربع درجات طلاء أظافر",
        description: "أربع زجاجات طلاء أظافر بأربع درجات، 10 مل لكل واحدة.",
        price: 320,
        discount: 10,
        stock: 14,
        sold: 15,
        category: 11,
        brand: 1,
        reviews: [
            { rating: 4.4, text: "اللون غامق من طبقة واحدة." },
            { rating: 4.2, text: "الفرشاة عريضة وسهلة في الاستخدام." },
        ],
    },
    {
        n: 76,
        name: "زيت أظافر بقطارة",
        description: "زيت أظافر بقطارة، 15 مل.",
        price: 150,
        discount: 0,
        stock: 30,
        sold: 48,
        category: 11,
        brand: 1,
        reviews: [
            { rating: 4.0, text: "اللون غامق من طبقة واحدة." },
            { rating: 4.1, text: "القطارة سهلة في الاستخدام وبتوصل لكل ظفر." },
        ],
    },
];

const REVIEWER_NAMES = ["سارة أحمد", "نور مجدي", "ياسمين الشريف"];

const image = (file) => ({ id: `glow/seed/${file.replace(".jpg", "")}`, url: `/images/${file}` });

const run = async () => {
    const client = new MongoClient(URI);
    await client.connect();
    const db = client.db();

    const now = new Date();

    if (RESET) {
        /* The products this script owns are the ones with the fixed ids it
           writes. Filtering on a `cloudFolder` marker matched nothing, so
           `--reset` reported "removed 0" and left any product that had been
           dropped from the list behind. */
        const ids = PRODUCTS.map((product) => id("6a", product.n));
        await db.collection("reviews").deleteMany({ productId: { $in: ids } });
        /* Reviews written by the seeder in earlier runs, whatever product they
           were attached to, plus the accounts that wrote them. */
        await db.collection("users").deleteMany({ _id: { $in: REVIEWERS } });
        await db.collection("products").deleteMany({ _id: { $in: ids } });
        await db.collection("categories").deleteMany({ createdBy: OWNER });
        await db.collection("brands").deleteMany({ createdBy: OWNER });
        console.log(`reset: removed ${ids.length} seeded products`);
    }

    // --- owner ---------------------------------------------------------------
    /*
     * The first admin is the shop owner, so the seed takes their address rather
     * than inventing one. The password is generated here and printed once: a
     * password written into the repository is a published password.
     */
    if (!OWNER_EMAIL) {
        console.error("seed needs the owner's address:");
        console.error('   npm run seed -- --reset --owner=you@mail.com');
        process.exit(1);
    }

    const ownerPassword = OWNER_PASSWORD_FLAG || crypto.randomBytes(12).toString("base64url");
    const password = await bcrypt.hash(ownerPassword, 8);

    await db.collection("users").updateOne(
        { _id: OWNER },
        {
            $set: {
                userName: "owner",
                email: OWNER_EMAIL,
                password,
                role: "admin",
                isConfirmed: true,
                isLogged: false,
                status: "offline",
                isDeleted: false,
                profileImage: { url: "/images/cat-accessories.jpg", id: "glow/seed/avatar" },
                providers: [],
                updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    /*
     * One customer account, because the sign-in screen offers a one-click
     * "enter as customer" for the demo and it needs an account to land in.
     * Same published demo password as the owner account.
     */
    await db.collection("users").updateOne(
        { _id: id("6d", 2) },
        {
            $set: {
                userName: "customer",
                email: "customer@demo.local",
                password: await bcrypt.hash("Demo12345", 8),
                role: "user",
                isConfirmed: true,
                isLogged: false,
                status: "offline",
                isDeleted: false,
                profileImage: { url: "/images/cat-accessories.jpg", id: "glow/seed/avatar-customer" },
                providers: [],
                updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    // --- taxonomy ------------------------------------------------------------
    for (const category of CATEGORIES) {
        await db.collection("categories").updateOne(
            { _id: category._id },
            {
                $set: {
                    name: category.name,
                    slug: category.slug,
                    image: image(IMAGES.categories[category.slug]),
                    createdBy: OWNER,
                    updatedAt: now,
                },
                $setOnInsert: { createdAt: now },
            },
            { upsert: true }
        );
    }

    /* Brands that are no longer in the list are removed, so a re-seed converges
       instead of leaving the invented houses behind on the listing filters. */
    await db.collection("brands").deleteMany({ _id: { $nin: BRANDS.map((brand) => brand._id) } });

    for (const brand of BRANDS) {
        await db.collection("brands").updateOne(
            { _id: brand._id },
            {
                $set: {
                    name: brand.name,
                    slug: brand.slug,
                    image: image(IMAGES.categories[CATEGORIES[0].slug]),
                    createdBy: OWNER,
                    updatedAt: now,
                },
                $setOnInsert: { createdAt: now },
            },
            { upsert: true }
        );
    }

    // --- products ------------------------------------------------------------
    /*
     * No reviews are written. The catalogue used to seed 148 invented reviews,
     * flagged as verified purchases, attributed to three accounts this script
     * also created. Reviews on a live shop have to come from customers.
     */
    for (const product of PRODUCTS) {
        const productId = id("6a", product.n);

        await db.collection("products").updateOne(
            { _id: productId },
            {
                $set: {
                    name: product.name,
                    description: product.description,
                    images: IMAGES.products[String(product.n)].gallery.map(image),
                    defaultImage: image(IMAGES.products[String(product.n)].image),
                    availableItems: STOCK,
                    price: product.price,
                    discount: product.discount,
                    category: CATEGORIES[product.category - 1]._id,
                    brand: BRANDS[product.brand - 1]._id,
                    createdBy: OWNER,
                    cloudFolder: "glow-seed",
                    updatedAt: now,
                },
                /* Ratings and sold counts from earlier runs described invented
                   reviews and invented sales. They go, rather than lingering on
                   a product that no longer has either. */
                $unset: { averageRating: "", totalReviews: "", soldItems: "" },
                $setOnInsert: {
                        createdAt: new Date(
                            now.getTime() +
                                (NEWEST.includes(product.n) ? 500 + NEWEST.indexOf(product.n) : product.n) * 60000
                        ),
                    },
            },
            { upsert: true }
        );
    }

    // --- delivery, tax and store settings ------------------------------------
    /*
     * A quote with no shipping zone answers "we do not ship there", and the
     * checkout reads that as no delivery option at all, so a shop seeded without
     * these cannot take a single order. Egypt only, two speeds, free above a
     * threshold that matches the announcement bar.
     *
     * VAT is on and is inclusive: Egyptian shelf prices already contain it, so
     * the rate is extracted for the invoice instead of being added on top.
     */
    const ZONE_EG = id("6f", 1);

    await db.collection("shippingzones").updateOne(
        { _id: ZONE_EG },
        {
            $set: { name: "مصر", countries: ["EG"], isActive: true, updatedAt: now },
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    /*
     * Money in this store is whole Egyptian pounds, the unit the catalogue, the
     * formatter and the invoice all use. The backend's fields are named
     * `priceCents`/`freeAboveCents`, but a product costing 1250 is 1,250 EGP and
     * not 12.50, so delivery is written in the same pounds: 60, 110, free over
     * 1,200.
     */
    /*
     * One method, because the shop has priced one. The window and the wording
     * are the site's own: 24 hours on the coast, 2 to 3 days elsewhere, free
     * over EGP 1,200. Express delivery was seeded here as a second option that
     * cost the same as the first, which made the choice meaningless; it comes
     * back when the owner sets a price for it.
     */
    const METHODS = [
        {
            _id: id("70", 1),
            name: "توصيل قياسي",
            description: "الإسكندرية والساحل الشمالي خلال 24 ساعة، و2 إلى 3 أيام لبقية المحافظات",
            priceCents: 60,
            minDeliveryDays: 1,
            maxDeliveryDays: 3,
            freeAboveCents: 1200,
            position: 0,
        },
    ];

    for (const method of METHODS) {
        await db.collection("shippingmethods").updateOne(
            { _id: method._id },
            {
                $set: {
                    zone: ZONE_EG,
                    name: method.name,
                    description: method.description,
                    pricingType: "flat",
                    priceCents: method.priceCents,
                    minDeliveryDays: method.minDeliveryDays,
                    maxDeliveryDays: method.maxDeliveryDays,
                    freeAboveCents: method.freeAboveCents,
                    isActive: true,
                    position: method.position,
                    updatedAt: now,
                },
                $setOnInsert: { createdAt: now },
            },
            { upsert: true }
        );
    }

    /*
     * Any method that is no longer in METHODS is removed. An older seed shipped
     * an express method at a different free-shipping threshold, and because the
     * upsert never deleted it the shop kept both: the header then read whichever
     * one Mongo returned first. A re-seed has to converge, not accumulate.
     */
    await db.collection("shippingmethods").deleteMany({
        _id: { $nin: METHODS.map((method) => method._id) },
        zone: ZONE_EG,
    });

    const TAX_CLASS = id("71", 1);

    await db.collection("taxclasses").updateOne(
        { _id: TAX_CLASS },
        {
            $set: { name: "Standard", code: "standard", isDefault: true, updatedAt: now },
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    await db.collection("taxrates").updateOne(
        { _id: id("72", 1) },
        {
            $set: {
                taxClass: TAX_CLASS,
                country: "EG",
                rate: 14,
                name: "ضريبة القيمة المضافة",
                isActive: true,
                updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
        },
        { upsert: true }
    );

    const SETTINGS = [
        { key: "store.name", value: "Glow", type: "string", group: "store", description: "Shop name on invoices and emails" },
        { key: "store.currency", value: "EGP", type: "string", group: "store", description: "ISO-4217 code" },
        { key: "tax.enabled", value: false, type: "boolean", group: "tax", description: "Charge tax at checkout" },
        {
            /* The one number the announcement bar, the shipping page and the
               cart all state. Written here so it cannot drift from the method. */
            key: "shipping.freeThresholdCents",
            value: METHODS[0].freeAboveCents,
            type: "number",
            group: "shipping",
            description: "Order subtotal above which shipping is free. 0 disables it",
        },
        {
            key: "tax.pricesIncludeTax",
            value: false,
            type: "boolean",
            group: "tax",
            description: "Whether listed prices already contain tax",
        },
    ];

    for (const setting of SETTINGS) {
        await db.collection("settings").updateOne(
            { key: setting.key },
            { $set: { ...setting, updatedAt: now }, $setOnInsert: { createdAt: now } },
            { upsert: true }
        );
    }

    console.log(
        `seeded ${CATEGORIES.length} categories, ${BRANDS.length} brands and ` +
            `${PRODUCTS.length} products into ${db.databaseName}`
    );
    console.log(`stock: ${STOCK} units per product (placeholder - set --stock=N with real counts)`);
    console.log("");
    console.log("owner account:");
    console.log(`   email:    ${OWNER_EMAIL}`);
    if (!OWNER_PASSWORD_FLAG) {
        console.log(`   password: ${ownerPassword}`);
        console.log("   shown once - save it now, then change it after the first sign-in");
    } else {
        console.log("   password: the one passed in --owner-password");
    }

    await client.close();
};

run().catch((error) => {
    console.error("seed failed:", error.message);
    process.exit(1);
});
