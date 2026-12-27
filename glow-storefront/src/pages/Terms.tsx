import { Link } from "react-router-dom";
import { useLocale } from "../i18n";
import { formatPrice, formatNumber } from "../lib/format";
import { useShopFacts } from "../lib/useShopFacts";

/**
 * Terms, written from what the shop can actually do.
 *
 * Every figure here comes from the same records checkout prices an order from:
 * the delivery method and its fee, the free-delivery threshold, the delivery
 * window and the return window. Nothing is typed into the copy, so the page
 * cannot promise a price the till does not charge. When the facts cannot be
 * read, the page says that instead of showing a stale number.
 */
export default function Terms() {
    const { t, locale } = useLocale();
    const facts = useShopFacts();

    const method = facts.data?.shipping.methods[0];
    /* Same single record the header reads; see Header.tsx. */
    const free = facts.data?.shipping.freeThresholdCents ?? method?.freeAboveCents ?? 0;
    const days = facts.data?.orders.returnWindowDays;

    const rows: Array<{ title: string; body: string }> = [
        { title: t("termsOrdersTitle"), body: t("termsOrdersBody") },
        {
            title: t("termsPricesTitle"),
            body: facts.data?.tax.pricesIncludeTax ? t("termsPricesBody") : t("termsPricesNoTax"),
        },
        {
            title: t("termsDeliveryTitle"),
            body: !facts.data
                ? t("termsDeliveryUnavailable")
                : method
                  ? [
                        free > 0
                            ? t("termsDeliveryMethod", {
                                  name: method.name,
                                  price: formatNumber(method.priceCents, locale),
                                  free: formatNumber(free, locale),
                              })
                            : t("termsDeliveryNoFree", {
                                  name: method.name,
                                  price: formatNumber(method.priceCents, locale),
                              }),
                        t("termsDeliveryWindow", {
                            min: formatNumber(method.minDeliveryDays, locale),
                            max: formatNumber(method.maxDeliveryDays, locale),
                        }),
                    ].join(" ")
                  : t("termsDeliveryUnavailable"),
        },
        {
            title: t("termsReturnsTitle"),
            body: days ? t("termsReturnsBody", { days: formatNumber(days, locale) }) : t("termsDeliveryUnavailable"),
        },
        { title: t("termsAccountTitle"), body: t("termsAccountBody") },
        { title: t("termsChangeTitle"), body: t("termsChangeBody") },
    ];

    return (
        <div className="container-glow flex max-w-3xl flex-col gap-space-lg py-space-xl">
            <div>
                <h1 className="text-headline-lg text-on-surface">{t("termsTitle")}</h1>
                <p className="mt-1 text-body-md text-on-surface-variant">{t("termsLead")}</p>
            </div>

            <div className="card-soft divide-y divide-outline-variant">
                {rows.map((row) => (
                    <section className="flex flex-col gap-1 p-space-md" key={row.title}>
                        <h2 className="text-label-lg text-on-surface">{row.title}</h2>
                        <p className="text-body-md text-on-surface-variant">{row.body}</p>
                    </section>
                ))}
            </div>

            <div className="flex flex-wrap gap-space-md text-label-md">
                <Link className="text-primary underline" to="/contact">
                    {t("footerContact")}
                </Link>
                <Link className="text-primary underline" to="/privacy">
                    {t("privacyTitle")}
                </Link>
                <Link className="text-primary underline" to="/shipping">
                    {t("shippingPageTitle")}
                </Link>
            </div>

            {method && (
                <p className="text-label-sm text-outline">
                    {t("termsDeliveryTitle")}: {formatPrice(method.priceCents, locale)}
                </p>
            )}
        </div>
    );
}
