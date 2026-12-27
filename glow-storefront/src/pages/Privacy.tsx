import { Link } from "react-router-dom";
import { useLocale } from "../i18n";
import { useShopFacts } from "../lib/useShopFacts";

/**
 * Privacy, describing what this build does and nothing more.
 *
 * Each line is checkable against the code: the fields the order collects, the
 * cash-on-delivery flow that never sees a card number, the two keys in local
 * storage, and the absence of any analytics or advertising script. No legal
 * claim is made beyond that.
 */
export default function Privacy() {
    const { t } = useLocale();
    const facts = useShopFacts();
    const supportEmail = facts.data?.store.supportEmail?.trim() ?? "";

    const rows: Array<{ title: string; body: string }> = [
        { title: t("privacyCollectTitle"), body: t("privacyCollectBody") },
        { title: t("privacyPaymentTitle"), body: t("privacyPaymentBody") },
        { title: t("privacyStorageTitle"), body: t("privacyStorageBody") },
        { title: t("privacySharingTitle"), body: t("privacySharingBody") },
        { title: t("privacyDeleteTitle"), body: t("privacyDeleteBody") },
    ];

    return (
        <div className="container-glow flex max-w-3xl flex-col gap-space-lg py-space-xl">
            <div>
                <h1 className="text-headline-lg text-on-surface">{t("privacyTitle")}</h1>
                <p className="mt-1 text-body-md text-on-surface-variant">{t("privacyLead")}</p>
            </div>

            <div className="card-soft divide-y divide-outline-variant">
                {rows.map((row) => (
                    <section className="flex flex-col gap-1 p-space-md" key={row.title}>
                        <h2 className="text-label-lg text-on-surface">{row.title}</h2>
                        <p className="text-body-md text-on-surface-variant">{row.body}</p>
                    </section>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-space-md text-label-md">
                <Link className="text-primary underline" to="/contact">
                    {t("footerContact")}
                </Link>
                <Link className="text-primary underline" to="/terms">
                    {t("termsTitle")}
                </Link>
                {supportEmail && (
                    <a className="text-primary underline" dir="ltr" href={`mailto:${supportEmail}`}>
                        {supportEmail}
                    </a>
                )}
            </div>
        </div>
    );
}
