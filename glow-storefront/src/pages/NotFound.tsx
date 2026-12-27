import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";

/** What a url that matches nothing gets, instead of the home page in disguise. */
export default function NotFound() {
    const { t } = useLocale();

    return (
        <div className="container-glow flex flex-col items-center gap-space-sm py-space-xl text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-surface-container text-outline">
                <Icon className="text-[26px]" name="search" />
            </span>
            <h1 className="text-headline-md text-on-surface">{t("pageNotFoundTitle")}</h1>
            <p className="text-body-md text-on-surface-variant">{t("pageNotFoundBody")}</p>
            <Link className="btn-primary mt-space-sm h-12 px-8" to="/products">
                {t("pageNotFoundCta")}
            </Link>
        </div>
    );
}
