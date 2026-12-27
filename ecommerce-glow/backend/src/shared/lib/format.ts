/**
 * The storefront's own money, number and date style, for documents that leave
 * the site: the invoice PDF and the invoice email.
 *
 * This mirrors `glow-storefront/src/lib/format.ts` (money and numbers) and
 * `glow-storefront/src/lib/orders.ts` (dates) on purpose, line for line. The
 * two projects deploy as separate builds - the storefront on Netlify, this API
 * on a Node host - so neither can import the other at runtime. What keeps them
 * from drifting is `npm run check:format`, which renders the same values
 * through both implementations and fails on any difference. If you change a
 * style here, change it there too and run the check.
 *
 * The storefront prints prices and dates in Latin digits even on the Arabic
 * screens - "1,250 ج.م" and "17 ديسمبر 2026", with the Arabic month name. A
 * document that leaves the shop should look like the shop, so both are
 * reproduced exactly, and `npm run check:format` fails the build if they drift.
 */

/** Matches `formatPrice(value, "ar")` in the storefront. */
export function formatPrice(value: number): string {
    const amount = new Intl.NumberFormat("ar-EG-u-nu-latn", {
        maximumFractionDigits: 0,
    }).format(Math.round(value));
    return `${amount} ج.م`;
}

/** Matches `formatNumber(value, "ar")` in the storefront. */
export function formatNumber(value: number): string {
    return new Intl.NumberFormat("ar-EG-u-nu-latn").format(value);
}

/**
 * Matches `formatDate(iso, "ar")` in the storefront.
 *
 * The timezone is pinned to the shop's own (Cairo) rather than the server's, so
 * an invoice printed by a host in UTC carries the same date the customer saw,
 * and the parity check against the golden file does not depend on where it runs.
 */
export function formatDate(date: Date): string {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Cairo",
    }).format(date);
}
