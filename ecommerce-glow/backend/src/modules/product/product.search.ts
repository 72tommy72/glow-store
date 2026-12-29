/**
 * Keyword handling for the public catalogue.
 *
 * The catalogue is Arabic, and shoppers do not type the orthography the data
 * was written in: they write "شنطه" for "شنطة", "اسود" for "أسود", "عطور"
 * without the hamza. A plain regex on the raw keyword matched almost none of
 * that, and an unescaped keyword like "a(" crashed the query outright.
 *
 * So every word is folded into a small character class set before it reaches
 * Mongo: the letters people swap become alternatives, the vowel marks are
 * dropped, and the leading "ال" is optional. Every word must match (the
 * catalogue narrows as the shopper types more), and a word may match the name,
 * the description, or the name of the product's category or brand.
 */

/** Arabic vowel marks, the dagger alif and the tatweel carry no meaning here. */
const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Characters with a meaning in a regular expression. */
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;

const escapeRegex = (value: string): string => value.replace(REGEX_SPECIALS, "\\$&");

/**
 * Letters a shopper uses interchangeably. Each becomes a character class, so
 * one typed word matches every spelling of it in the catalogue.
 */
const LETTER_CLASSES: Array<[RegExp, string]> = [
    [/[اأإآٱ]/g, "[اأإآٱ]"],
    [/[هة]/g, "[هة]"],
    [/[يى]/g, "[يى]"],
    [/[وؤ]/g, "[وؤ]"],
    [/[ئء]/g, "[ئء]"],
];

const foldWord = (word: string): string => {
    const stripped = word.replace(DIACRITICS, "");
    if (!stripped) return "";

    /*
     * "الشنطة" and "شنطة" are the same word to a shopper. The article is made
     * optional rather than removed, so both spellings still match the data.
     */
    const article = stripped.length > 3 && stripped.startsWith("ال");
    const body = escapeRegex(article ? stripped.slice(2) : stripped);

    return LETTER_CLASSES.reduce(
        (pattern, [letters, replacement]) => pattern.replace(letters, replacement),
        body
    );
};

/**
 * One case-insensitive pattern per word of the keyword, ready for `$regex`.
 * Empty words and duplicate words are dropped; the rest are capped so a pasted
 * paragraph cannot turn into an expensive query.
 */
export const buildKeywordPatterns = (keyword: string): RegExp[] => {
    const words = String(keyword)
        .split(/\s+/)
        .map((word) => foldWord(word))
        .filter(Boolean);

    return Array.from(new Set(words))
        .slice(0, 8)
        .map((word) => new RegExp(word, "i"));
};
