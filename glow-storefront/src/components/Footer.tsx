import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";
import { useLocale } from "../i18n";
import { contactEmail, contactPhone, contactPhoneHref, hasContact } from "../lib/contact";
import { api } from "../lib/api";

export default function Footer() {
    const { t, locale } = useLocale();

    /* The design pinned a year into the footer copy. A shop that opens in one
       year and trades into the next would print a stale date, so the year comes
       from the clock at render and keeps the locale's numerals. */
    const year = String(new Date().getFullYear()).replace(/\d/g, (d) =>
        locale === "ar" ? "0123456789"[Number(d)] : d
    );
    const [email, setEmail] = useState("");
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);

    /**
     * The address is kept by the API, and the confirmation appears only after it
     * answers. The form used to say "done" without sending anything, which told
     * the customer something untrue.
     */
    const subscribe = async (event: React.FormEvent) => {
        event.preventDefault();
        const address = email.trim();
        if (!address || busy) return;
        setBusy(true);
        try {
            await api.newsletter(address);
            setDone(true);
            setEmail("");
        } catch {
            setDone(false);
        } finally {
            setBusy(false);
        }
    };

    return (
        <footer className="mt-space-xl bg-surface-container-low">
            {/* Newsletter: the design puts it in a raised card that overlaps the
                footer's top edge. */}
            <div className="container-glow">
                <div className="-mt-space-lg card-raised flex flex-col items-center gap-space-md px-gutter py-space-xl text-center md:flex-row md:justify-between md:text-start">
                    <div>
                        <h2 className="text-headline-md text-on-surface">{t("newsletterTitle")}</h2>
                        <p className="mt-1 text-body-md text-on-surface-variant">{t("newsletterBody")}</p>
                    </div>
                    <form
                        className="flex w-full max-w-md items-center gap-2"
                        onSubmit={subscribe}
                    >
                        <label className="flex h-12 flex-1 items-center rounded-full bg-surface-container-low px-5">
                            <input
                                aria-label={t("newsletterPlaceholder")}
                                className="w-full bg-transparent text-body-md outline-none placeholder:text-outline"
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder={t("newsletterPlaceholder")}
                                type="email"
                                value={email}
                            />
                        </label>
                        <button className="btn-primary h-12 shrink-0" disabled={busy} type="submit">
                            {t("newsletterCta")}
                        </button>
                    </form>
                </div>
                {done && (
                    <p className="mt-space-sm text-center text-label-md text-secondary md:text-end">
                        {t("newsletterDone")}
                    </p>
                )}
            </div>

            <div className="container-glow grid grid-cols-2 gap-space-lg py-space-xl md:grid-cols-4">
                <div className="col-span-2 md:col-span-1">
                    <div className="flex items-center gap-2">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary">
                            <Icon className="text-[18px]" name="sparkle" />
                        </span>
                        <span className="font-latin text-[17px] font-extrabold tracking-[0.14em]">GLOW</span>
                    </div>
                    <p className="mt-space-sm max-w-[22ch] text-body-sm text-on-surface-variant">
                        {t("brandPlace")}
                    </p>
                </div>

                <nav className="flex flex-col gap-2" aria-label={t("footerShop")}>
                    <h3 className="text-label-lg text-on-surface">{t("footerShop")}</h3>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/products">
                        {t("listingTitle")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/products?sort=newest">
                        {t("navNew")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/products?sort=rating">
                        {t("bestTitle")}
                    </Link>
                </nav>

                <nav className="flex flex-col gap-2" aria-label={t("footerHelp")}>
                    <h3 className="text-label-lg text-on-surface">{t("footerHelp")}</h3>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/shipping">
                        {t("shippingPageTitle")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/returns">
                        {t("returnsPageTitle")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/track">
                        {t("trackFooterLink")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/contact">
                        {t("contactTitle")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/terms">
                        {t("termsTitle")}
                    </Link>
                    <Link className="text-body-sm text-on-surface-variant hover:text-primary" to="/privacy">
                        {t("privacyTitle")}
                    </Link>
                    {/* Contact details come from configuration: real links when
                        they are set, plain text when they are not. */}
                    {contactEmail ? (
                        <a className="text-body-sm text-on-surface-variant hover:text-primary" href={`mailto:${contactEmail}`}>
                            {contactEmail}
                        </a>
                    ) : null}
                    {contactPhone ? (
                        <a className="text-body-sm text-on-surface-variant hover:text-primary" href={`tel:${contactPhoneHref}`}>
                            {contactPhone}
                        </a>
                    ) : null}
                    {!hasContact ? (
                        <span className="text-body-sm text-on-surface-variant">{t("footerContact")}</span>
                    ) : null}
                </nav>

                <div className="flex flex-col gap-2">
                    <h3 className="text-label-lg text-on-surface">{t("footerPayments")}</h3>
                    {/* Only what the shop can actually take. A wall of card and
                        wallet marks on a store that takes cash would be the
                        fastest way to lose a customer at the last step; the
                        marks come back when the payment does. */}
                    <div className="flex flex-wrap gap-2">
                        <span className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 text-[11px] font-semibold text-on-surface-variant">
                            {t("paymentCash")}
                        </span>
                    </div>
                </div>
            </div>

            <div className="border-t border-outline-variant">
                <div className="container-glow flex flex-col items-center justify-between gap-2 py-space-md text-label-sm text-on-surface-variant md:flex-row">
                    <span>{t("footerRights", { year })}</span>
                    <span>{t("footerAddress")}</span>
                </div>
            </div>
        </footer>
    );
}
