import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { formatNumber } from "../lib/format";
import { useShopFacts } from "../lib/useShopFacts";

/**
 * Returns and exchanges, on the same rule: only terms the site already states.
 * The fourteen days and the collection from the delivery address are the
 * promise the home page and the product page already make; nothing is added
 * about condition, refund timing or who pays for what, because the store has
 * not said.
 */
export default function Returns() {
    const { t, locale } = useLocale();
    const facts = useShopFacts();
    const days = facts.data?.orders.returnWindowDays;

    const rows = [
        {
            label: t("retWindowLabel"),
            value: days ? t("retWindowValue", { days: formatNumber(days, locale) }) : t("shippingUnavailable"),
        },
        { label: t("retCollectLabel"), value: t("retCollectValue") },
        { label: t("retExchangeLabel"), value: t("retExchangeValue") },
    ];

    return (
        <div className="container-glow flex max-w-3xl flex-col gap-space-lg py-space-xl">
            <div className="flex flex-col gap-space-sm">
                <h1 className="text-headline-lg text-on-surface">{t("returnsPageTitle")}</h1>
                <p className="text-body-md text-on-surface-variant">{t("returnsPageLead")}</p>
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
                <Link className="flex w-fit items-center gap-2 text-primary hover:underline" to="/shipping">
                    <Icon className="text-[16px]" name="arrow" />
                    {t("shippingPageTitle")}
                </Link>
                <Link className="text-primary hover:underline" to="/account/returns">
                    {t("returnsTitle")}
                </Link>
                <Link className="text-primary hover:underline" to="/contact">
                    {t("contactTitle")}
                </Link>
            </div>
        </div>
    );
}
