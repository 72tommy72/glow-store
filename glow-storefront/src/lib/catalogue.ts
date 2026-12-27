/**
 * English catalogue copy and variant axes.
 *
 * The product schema has a single `name` and `description` field and no variant
 * model, so the database holds the Arabic copy and this module holds the English
 * translations and the variant axes, both keyed by the fixed ids the seed script
 * writes. A missing entry falls back to the Arabic name, which is why a product
 * added from the admin console still reads correctly.
 *
 * Variants here are display data: choosing a shade does not change price, stock
 * or the cart line, because nothing on the server can carry that yet. The axes
 * are per product rather than per category guesswork: make-up carries shades and
 * volumes, skin care carries volumes, bags carry colour and size, accessories
 * carry colour and size. Building the server-side variant model is what turns
 * these into real selections.
 */

export interface VariantOption {
    key: string;
    ar: string;
    en: string;
    /** Only for colour and shade axes. */
    swatch?: string;
}

export interface VariantAxis {
    kind: "colour" | "shade" | "size" | "volume" | "scent";
    ar: string;
    en: string;
    options: VariantOption[];
}

export const productNameEn: Record<string, string> = {
    "6a0000000000000000000001": "Straw bag, ring handle",
    "6a0000000000000000000002": "Woven midi bag, magnetic clasp",
    "6a0000000000000000000003": "Leather clutch with two clasps",
    "6a0000000000000000000004": "Canvas tote, leather handles",
    "6a0000000000000000000005": "Matte lipstick",
    "6a0000000000000000000006": "Liquid foundation, medium coverage",
    "6a0000000000000000000009": "Vitamin C serum",
    "6a0000000000000000000010": "Night cream, glycerin and shea",
    "6a0000000000000000000011": "Daily moisturising cream",
    "6a0000000000000000000012": "Daily cleanser, sensitive skin",
    "6a0000000000000000000013": "Acetate sunglasses",
    "6a0000000000000000000014": "Fine gold bracelet",
    "6a0000000000000000000015": "Gold hoop earrings",
    "6a0000000000000000000016": "Gold chain necklace",
    "6a0000000000000000000017": "Black leather tote, side zip",
    "6a0000000000000000000018": "Pink quilted tote, twin handles",
    "6a0000000000000000000019": "Tan shoulder bag, front clasp",
    "6a0000000000000000000020": "Gold-plated necklace and earring set",
    "6a0000000000000000000021": "Gold-plated ring, synthetic stone",
    "6a0000000000000000000022": "Gold-plated hoops",
    "6a0000000000000000000023": "Four-shade eyeshadow palette",
    "6a0000000000000000000024": "Pressed powder, green compact",
    "6a0000000000000000000026": "Moisturiser for dry skin",
    "6a0000000000000000000027": "Light hydrating serum",
    "6a0000000000000000000028": "Rich cream for dry skin",
    "6a0000000000000000000029": "Oud and vanilla eau de parfum",
    "6a0000000000000000000030": "Rose and peony eau de parfum",
    "6a0000000000000000000031": "White musk eau de parfum",
    "6a0000000000000000000032": "Amber and sandalwood eau de parfum",
    "6a0000000000000000000034": "Jasmine eau de parfum",
    "6a0000000000000000000035": "Floral mini perfume",
    "6a0000000000000000000036": "White pillar candle",
    "6a0000000000000000000037": "Eucalyptus candle",
    "6a0000000000000000000038": "Sandalwood candle",
    "6a0000000000000000000039": "Small lavender candle",
    "6a0000000000000000000040": "Oud incense in a bowl",
    "6a0000000000000000000041": "Amber and musk candle",
    "6a0000000000000000000042": "Sandalwood incense sticks",
    "6a0000000000000000000043": "Three-piece face and eye brush set",
    "6a0000000000000000000044": "Five-piece brush set with pouch",
    "6a0000000000000000000045": "Five base brushes, synthetic bristles",
    "6a0000000000000000000046": "Large foundation brush",
    "6a0000000000000000000047": "Brush set, wooden handles",
    "6a0000000000000000000050": "Olive-oil bath set",
    "6a0000000000000000000051": "Gift box, two soaps and a wooden brush",
    "6a0000000000000000000052": "Three-oil set for body and hair",
    "6a0000000000000000000053": "Kraft box with a linen pouch",
    "6a0000000000000000000054": "Rigid gift box with satin ribbon",
    "6a0000000000000000000055": "Five-piece care set",
    "6a0000000000000000000056": "Candle and incense set with wooden holder",
    "6a0000000000000000000057": "Shampoo for dry hair",
    "6a0000000000000000000058": "Conditioner for coloured hair",
    "6a0000000000000000000059": "Hair mask for damaged hair",
    "6a0000000000000000000060": "Argan hair oil",
    "6a0000000000000000000061": "Split-end serum",
    "6a0000000000000000000062": "Light hair oil for fine hair",
    "6a0000000000000000000063": "Scalp wash for oily roots",
    "6a0000000000000000000064": "Oil body scrub",
    "6a0000000000000000000065": "Shea body lotion",
    "6a0000000000000000000066": "Body butter jars, two scents",
    "6a0000000000000000000068": "Almond body oil",
    "6a0000000000000000000069": "Brown-sugar body scrub",
    "6a0000000000000000000070": "Dry body brush, natural bristles",
    "6a0000000000000000000071": "Glossy black nail polish",
    "6a0000000000000000000072": "Metallic copper nail polish",
    "6a0000000000000000000073": "Green nail polish, wide brush",
    "6a0000000000000000000074": "Pink nail polish with detail brush",
    "6a0000000000000000000075": "Four-shade nail polish set",
    "6a0000000000000000000076": "Nail oil with dropper",
};

export const productDescriptionEn: Record<string, string> = {
    "6a0000000000000000000001": "A hand-woven straw bag with a single ring handle, sized for a whole day out.",
    "6a0000000000000000000002": "A mid-size woven bag with a magnetic clasp and an inside pocket.",
    "6a0000000000000000000003": "A small clay-toned leather clutch with two metal clasps.",
    "6a0000000000000000000004": "A heavy canvas tote with natural leather handles, sized for a laptop and the day.",
    "6a0000000000000000000005": "A matte lipstick that sits light on the lips, in six shades.",
    "6a0000000000000000000006": "A buildable medium-coverage liquid foundation, in eight shades.",
    "6a0000000000000000000009": "A 10% vitamin C serum, in 30 ml and 50 ml.",
    "6a0000000000000000000010": "A rich night cream with glycerin and shea butter, in 50 ml and 100 ml.",
    "6a0000000000000000000011": "A light, non-greasy daily cream, 50 ml.",
    "6a0000000000000000000012": "A daily cleanser for sensitive skin, in 200 ml and 400 ml.",
    "6a0000000000000000000013": "Black acetate sunglasses with UV400 lenses.",
    "6a0000000000000000000014": "A fine gold-plated bracelet, in S, M and L.",
    "6a0000000000000000000015": "Light gold-plated hoop earrings, in two colours.",
    "6a0000000000000000000016": "A medium-weight gold-plated chain, in 40 cm and 45 cm.",
    "6a0000000000000000000017": "A large leather tote with a side zip and two top handles, sized for a laptop and the rest of the day.",
    "6a0000000000000000000018": "A quilted bag with twin handles, a top zip and a firm base, sized for everyday essentials.",
    "6a0000000000000000000019": "A leather shoulder bag with a front clasp and an adjustable long strap.",
    "6a0000000000000000000020": "A matching necklace and earring set in gold plate, boxed.",
    "6a0000000000000000000021": "A gold-plated ring with a synthetic stone, in sizes 5 to 9.",
    "6a0000000000000000000022": "Light gold-plated hoop earrings.",
    "6a0000000000000000000023": "A palette with four pressed shades and a mirror inside the lid.",
    "6a0000000000000000000024": "A pressed powder in a green compact, with an application puff.",
    "6a0000000000000000000026": "A moisturiser with a cream texture, in a 50 ml and 100 ml jar.",
    "6a0000000000000000000027": "A serum in an amber dropper bottle, 30 ml and 50 ml.",
    "6a0000000000000000000028": "A rich cream in a glass jar, 60 ml.",
    "6a0000000000000000000029": "A perfume in a square bottle, 50 ml and 100 ml.",
    "6a0000000000000000000030": "A perfume in a small faceted bottle, 50 ml.",
    "6a0000000000000000000031": "A perfume in a rectangular bottle with a gold cap, 100 ml.",
    "6a0000000000000000000032": "A perfume in a round bottle with a gold cap and cord, 100 ml.",
    "6a0000000000000000000034": "A perfume in a clear bottle with a blank label, 50 ml and 100 ml.",
    "6a0000000000000000000035": "A 15 ml mini perfume with a pump cap.",
    "6a0000000000000000000036": "A white pillar candle with a cotton wick, to be burned on a heatproof holder.",
    "6a0000000000000000000037": "A candle in a green glass jar with a cork lid, 150 g.",
    "6a0000000000000000000038": "A candle in a green jar on a stone base, 150 g.",
    "6a0000000000000000000039": "A small candle in a metal tin, 90 g.",
    "6a0000000000000000000040": "Incense in a ceramic bowl with wooden sticks, 20 sticks.",
    "6a0000000000000000000041": "A candle in an amber jar with a metal lid on a wooden base, 200 g.",
    "6a0000000000000000000042": "Incense sticks in a card box, 40 sticks.",
    "6a0000000000000000000043": "A three-piece make-up brush set with synthetic bristles.",
    "6a0000000000000000000044": "A small pink brush set, five pieces with a pouch.",
    "6a0000000000000000000045": "Five base brushes for face and eyes with synthetic bristles.",
    "6a0000000000000000000046": "A large foundation brush with cotton pads.",
    "6a0000000000000000000047": "A make-up brush set with wooden handles and synthetic bristles.",
    "6a0000000000000000000050": "A set with a 100 g olive-oil soap bar, a natural loofah and a linen pouch.",
    "6a0000000000000000000051": "A gift box with two plant-based soap bars, a wooden brush and dried roses.",
    "6a0000000000000000000052": "A set of three 30 ml oils (almond, jojoba, argan) in a box.",
    "6a0000000000000000000053": "A kraft box holding a natural linen drawstring pouch.",
    "6a0000000000000000000054": "A rigid gift box 25×20×10 cm with a satin ribbon, empty.",
    "6a0000000000000000000055": "A set with a wooden body brush, a 100 g soap, a 100 ml oil, a loofah and a 90 g candle.",
    "6a0000000000000000000056": "A set with a 200 g candle, 20 incense sticks and a wooden holder, wrapped with a faux bouquet.",
    "6a0000000000000000000057": "A shampoo in a pump bottle, 250 ml and 500 ml.",
    "6a0000000000000000000058": "A conditioner in a pump bottle, 250 ml.",
    "6a0000000000000000000059": "A hair mask in a tube, 200 ml.",
    "6a0000000000000000000060": "A hair oil in an amber bottle, 100 ml.",
    "6a0000000000000000000061": "An ends serum in a dropper bottle, 50 ml.",
    "6a0000000000000000000062": "A light hair oil in a dropper bottle, 50 ml.",
    "6a0000000000000000000063": "A hair wash in a pump bottle, 500 ml.",
    "6a0000000000000000000064": "A body scrub in a black tub, 250 g.",
    "6a0000000000000000000065": "A body lotion in a pump bottle, 250 ml and 500 ml.",
    "6a0000000000000000000066": "Two 50 g body butter jars in two scents.",
    "6a0000000000000000000068": "A body oil in a bottle, 100 ml.",
    "6a0000000000000000000069": "A sugar body scrub in a bowl, 200 g.",
    "6a0000000000000000000070": "A body brush with natural bristles and a wooden handle.",
    "6a0000000000000000000071": "A glossy nail polish, 11 ml.",
    "6a0000000000000000000072": "A metallic copper nail polish, 11 ml.",
    "6a0000000000000000000073": "A green nail polish with a wide brush, 10 ml.",
    "6a0000000000000000000074": "A pink nail polish with a detail brush, 10 ml.",
    "6a0000000000000000000075": "Four nail polish bottles in four shades, 10 ml each.",
    "6a0000000000000000000076": "A nail oil with a dropper, 15 ml.",
};

export const categoryNameEn: Record<string, string> = {
    "6b0000000000000000000001": "Bags",
    "6b0000000000000000000002": "Make-up",
    "6b0000000000000000000003": "Skin care",
    "6b0000000000000000000004": "Accessories",
    "6b0000000000000000000005": "Perfume",
    "6b0000000000000000000006": "Candles & incense",
    "6b0000000000000000000007": "Care tools",
    "6b0000000000000000000008": "Gifts & sets",
    "6b0000000000000000000009": "Hair care",
    "6b0000000000000000000010": "Body care",
    "6b0000000000000000000011": "Nail care",
};

export const brandNameEn: Record<string, string> = {
    "6c0000000000000000000001": "Glow",
};

/**
 * NOT RENDERED ANY MORE.
 *
 * These axes were display-only: choosing a shade changed no price, no stock and
 * no cart line, because the server has no variant model to carry a choice. A
 * control that changes nothing is worse than no control, so the product page
 * stopped showing them. The data stays here for the day the catalogue gains
 * real variants (price, stock and cart line per option); until then nothing
 * reads it.
 */
export const productVariants: Record<string, VariantAxis[]> = {
    "6a0000000000000000000001": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "natural", "ar": "طبيعي", "en": "Natural", "swatch": "#d9c39a"}, {"key": "white", "ar": "أبيض", "en": "White", "swatch": "#f0ebe2"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000002": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "beige", "ar": "بيج", "en": "Beige", "swatch": "#d8c3a5"}, {"key": "olive", "ar": "زيتي", "en": "Olive", "swatch": "#6b6a4b"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000003": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "natural", "ar": "طبيعي", "en": "Natural", "swatch": "#d9c39a"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "one", "ar": "مقاس واحد", "en": "One size"}]},
    ],
    "6a0000000000000000000004": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "beige", "ar": "بيج", "en": "Beige", "swatch": "#ddd3c4"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000005": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c58f79"}, {"key": "rose", "ar": "وردي دافي", "en": "Warm rose", "swatch": "#c96b72"}, {"key": "terra", "ar": "تيراكوتا", "en": "Terracotta", "swatch": "#b4553c"}, {"key": "red", "ar": "أحمر كلاسيك", "en": "Classic red", "swatch": "#a51f2b"}, {"key": "berry", "ar": "توت", "en": "Berry", "swatch": "#7d2740"}, {"key": "brown", "ar": "بني", "en": "Brown", "swatch": "#6d4335"}]},
    ],
    "6a0000000000000000000006": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "110", "ar": "فاتح جداً", "en": "Very fair", "swatch": "#f2d9c6"}, {"key": "120", "ar": "فاتح", "en": "Fair", "swatch": "#eccdb4"}, {"key": "210", "ar": "بيج فاتح", "en": "Light beige", "swatch": "#e0bb9c"}, {"key": "220", "ar": "بيج", "en": "Beige", "swatch": "#d3a882"}, {"key": "310", "ar": "قمحي", "en": "Wheat", "swatch": "#c08f66"}, {"key": "320", "ar": "عسلي", "en": "Honey", "swatch": "#a97a52"}, {"key": "410", "ar": "بني فاتح", "en": "Light brown", "swatch": "#8c5f3e"}, {"key": "420", "ar": "بني", "en": "Brown", "swatch": "#6f4630"}]},
    ],
    "6a0000000000000000000009": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "30", "ar": "30 مل", "en": "30 ml"}, {"key": "50", "ar": "50 مل", "en": "50 ml"}]},
    ],
    "6a0000000000000000000010": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000011": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}]},
    ],
    "6a0000000000000000000012": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "400", "ar": "400 مل", "en": "400 ml"}]},
    ],
    "6a0000000000000000000013": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}, {"key": "tortoise", "ar": "تورتواز", "en": "Tortoise", "swatch": "#8a5a2b"}, {"key": "beige", "ar": "بيج", "en": "Beige", "swatch": "#d7c3a8"}]},
    ],
    "6a0000000000000000000014": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "s", "ar": "S", "en": "S"}, {"key": "m", "ar": "M", "en": "M"}, {"key": "l", "ar": "L", "en": "L"}]},
    ],
    "6a0000000000000000000015": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
    ],
    "6a0000000000000000000016": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
        {"kind": "size", "ar": "الطول", "en": "Length", "options": [{"key": "40", "ar": "40 سم", "en": "40 cm"}, {"key": "45", "ar": "45 سم", "en": "45 cm"}]},
    ],
    "6a0000000000000000000017": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "natural", "ar": "طبيعي", "en": "Natural", "swatch": "#d9c39a"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}, {"key": "tan", "ar": "بني فاتح", "en": "Tan", "swatch": "#b98b5e"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000018": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "natural", "ar": "طبيعي", "en": "Natural", "swatch": "#d9c39a"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}, {"key": "tan", "ar": "بني فاتح", "en": "Tan", "swatch": "#b98b5e"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000019": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "natural", "ar": "طبيعي", "en": "Natural", "swatch": "#d9c39a"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#2b2523"}, {"key": "tan", "ar": "بني فاتح", "en": "Tan", "swatch": "#b98b5e"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "m", "ar": "وسط", "en": "Medium"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000020": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "one", "ar": "مقاس واحد", "en": "One size"}]},
    ],
    "6a0000000000000000000021": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "one", "ar": "مقاس واحد", "en": "One size"}]},
    ],
    "6a0000000000000000000022": [
        {"kind": "colour", "ar": "اللون", "en": "Colour", "options": [{"key": "gold", "ar": "ذهبي", "en": "Gold", "swatch": "#c9a227"}, {"key": "silver", "ar": "فضي", "en": "Silver", "swatch": "#c0c0c0"}]},
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "one", "ar": "مقاس واحد", "en": "One size"}]},
    ],
    "6a0000000000000000000023": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c58f79"}, {"key": "rose", "ar": "وردي", "en": "Rose", "swatch": "#d98a90"}, {"key": "terra", "ar": "تيراكوتا", "en": "Terracotta", "swatch": "#b4553c"}, {"key": "brown", "ar": "بني", "en": "Brown", "swatch": "#6d4335"}]},
    ],
    "6a0000000000000000000024": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c58f79"}, {"key": "rose", "ar": "وردي", "en": "Rose", "swatch": "#d98a90"}, {"key": "terra", "ar": "تيراكوتا", "en": "Terracotta", "swatch": "#b4553c"}, {"key": "brown", "ar": "بني", "en": "Brown", "swatch": "#6d4335"}]},
    ],
    "6a0000000000000000000026": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000027": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000028": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000029": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000030": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000031": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000032": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000034": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000035": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "50", "ar": "50 مل", "en": "50 ml"}, {"key": "100", "ar": "100 مل", "en": "100 ml"}]},
    ],
    "6a0000000000000000000036": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000037": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000038": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000039": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000040": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000041": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000042": [
        {"kind": "size", "ar": "الحجم", "en": "Size", "options": [{"key": "s", "ar": "صغير", "en": "Small"}, {"key": "l", "ar": "كبير", "en": "Large"}]},
        {"kind": "scent", "ar": "الرائحة", "en": "Scent", "options": [{"key": "amber", "ar": "عنبر", "en": "Amber"}, {"key": "jasmine", "ar": "ياسمين", "en": "Jasmine"}, {"key": "oud", "ar": "عود", "en": "Oud"}, {"key": "citrus", "ar": "حمضيات", "en": "Citrus"}]},
    ],
    "6a0000000000000000000043": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000044": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000045": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000046": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000047": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000050": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000051": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000052": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000053": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000054": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000055": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000056": [
        {"kind": "size", "ar": "المقاس", "en": "Size", "options": [{"key": "std", "ar": "قياسي", "en": "Standard"}, {"key": "lg", "ar": "كبير", "en": "Large"}]},
    ],
    "6a0000000000000000000057": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000058": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000059": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000060": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000061": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000062": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000063": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "250", "ar": "250 مل", "en": "250 ml"}, {"key": "500", "ar": "500 مل", "en": "500 ml"}]},
    ],
    "6a0000000000000000000064": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000065": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000066": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000068": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000069": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000070": [
        {"kind": "volume", "ar": "الحجم", "en": "Volume", "options": [{"key": "200", "ar": "200 مل", "en": "200 ml"}, {"key": "300", "ar": "300 مل", "en": "300 ml"}]},
    ],
    "6a0000000000000000000071": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
    "6a0000000000000000000072": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
    "6a0000000000000000000073": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
    "6a0000000000000000000074": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
    "6a0000000000000000000075": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
    "6a0000000000000000000076": [
        {"kind": "shade", "ar": "الدرجة", "en": "Shade", "options": [{"key": "nude", "ar": "نيود", "en": "Nude", "swatch": "#c9a08a"}, {"key": "red", "ar": "أحمر", "en": "Red", "swatch": "#a51f2b"}, {"key": "black", "ar": "أسود", "en": "Black", "swatch": "#211f1e"}]},
    ],
};
