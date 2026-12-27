import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { formatPrice, formatNumber } from "../lib/format";
import { useShopFacts } from "../lib/useShopFacts";

/**
 * Delivery terms, read from the shop's own records.
 *
 * The fee, the free-delivery threshold and the delivery window are the same
 * settings the checkout prices an order from, so this page cannot promise a
 * number the till disagrees with. When the API cannot be reached the page says
 * so rather than printing a figure that may have changed.
 */
export default function Shipping() {
    const { t, locale } = useLocale();
    const facts = useShopFacts();

    const method = facts.data?.shipping.methods[0];
    /* Same single record the header reads; see Header.tsx. */
    const free = facts.data?.shipping.freeThresholdCents ?? method?.freeAboveCents ?? 0;

    const rows = [
        {
            label: t("shippingMethodLabel"),
            value: method
                ? `${method.name} — ${formatPrice(method.priceCents, locale)}`
                : t("shippingUnavailable"),
        },
        {
            label: t("shippingWindowLabel"),
            value: method
                ? t("daysRange", {
                      min: formatNumber(method.minDeliveryDays, locale),
                      max: formatNumber(method.maxDeliveryDays, locale),
                  })
                : t("shippingUnavailable"),
        },
        {
            label: t("shipFreeLabel"),
            value:
                free > 0
                    ? t("shipFreeValue", { amount: formatNumber(free, locale) })
                    : t("shippingNoFree"),
        },
        { label: t("shipPayLabel"), value: t("paymentCash") },
    ];

    return (
        <div className="container-glow flex max-w-3xl flex-col gap-space-lg py-space-xl">
            <div className="flex flex-col gap-space-sm">
                <h1 className="text-headline-lg text-on-surface">{t("shippingPageTitle")}</h1>
                <p className="text-body-md text-on-surface-variant">{t("shippingPageLead")}</p>
            </div>

            <dl className="card-soft divide-y divide-outline-variant">
                {rows.map((row) => (
                    <div className="flex flex-col gap-1 p-space-md sm:flex-row sm:items-baseline sm:justify-between sm:gap-space-md" key={row.label}>
                        <dt className="text-label-lg text-on-surface">{row.label}</dt>
                        <dd className="text-body-md text-on-surface-variant sm:text-end">{row.value}</dd>
                    </div>
                ))}
            </dl>

            <div className="flex flex-wrap gap-space-md text-label-md">
                <Link className="flex w-fit items-center gap-2 text-primary hover:underline" to="/returns">
                    <Icon className="text-[16px]" name="arrow" />
                    {t("returnsPageTitle")}
                </Link>
                <Link className="text-primary hover:underline" to="/terms">
                    {t("termsTitle")}
                </Link>
            </div>
        </div>
    );
}
