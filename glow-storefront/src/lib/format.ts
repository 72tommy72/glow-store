import type { Locale } from "../i18n";

/**
 * NOTE: the API prints invoices, and it cannot import this file - the two
 * deploy as separate builds. `ecommerce-glow/backend/src/shared/lib/format.ts`
 * mirrors it, and `npm run check:format` in the backend fails the build when
 * the two disagree. Changing a style here means changing it there too; do not
 * "simplify" the pair into one file, because neither deploy can reach the
 * other's source.
 *
 * Prices in the designs are written in Latin digits with the Arabic pound
 * abbreviation after them ("850 ج.م"), including on the Arabic screens, so the
 * formatter keeps Latin numerals in both locales. Forcing Arabic-Indic digits
 * would look foreign next to the design's own price chips.
 */
export function formatPrice(value: number, locale: Locale): string {
    /* Storefront prices are whole pounds: a 15% discount on 1,450 should read
       1,233, not 1,232.5. Rounding at the display layer keeps the stored price
       and the discount percentage exact. */
    const amount = new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG", {
        maximumFractionDigits: 0,
    }).format(Math.round(value));
    return `${amount} ${locale === "ar" ? "ج.م" : "EGP"}`;
}

export function formatNumber(value: number, locale: Locale): string {
    return new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG").format(value);
}

/** The server exposes finalPrice as a virtual; fall back if it is missing. */
export function priceOf(price: number, discount?: number): number {
    if (!discount) return price;
    return Number((price - (price * discount) / 100).toFixed(2));
}

export function savingOf(price: number, discount?: number): number {
    if (!discount) return 0;
    return Number(((price * discount) / 100).toFixed(2));
}

/**
 * The one discount figure the shop shows.
 *
 * The stored `discount` field is not trustworthy as a percentage: some seeded
 * products carry a pound amount in it, which is how a card ended up advertising
 * "56%" off a 600 pound cream. The percentage is therefore derived from the two
 * prices the page actually prints, so the badge and the price can never
 * disagree.
 */
export function discountPercent(price: number, final: number): number {
    if (!price || price <= 0 || final >= price) return 0;
    return Math.round(((price - final) / price) * 100);
}
