import { Outlet } from "react-router-dom";
import AccountNav from "../components/AccountNav";
import { useLocale } from "../i18n";

/** The account shell from glow_web_11: sidebar plus whatever page is open. */
export default function Account() {
    const { t } = useLocale();

    return (
        <div className="container-glow grid gap-space-lg py-space-lg md:grid-cols-[240px_1fr]">
            <AccountNav />
            <section className="min-w-0">
                <h1 className="mb-space-md text-headline-lg text-on-surface">{t("accountTitle")}</h1>
                <Outlet />
            </section>
        </div>
    );
}
