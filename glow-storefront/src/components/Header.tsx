import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Icon from "./Icon";
import { useLocale } from "../i18n";
import { useShopFacts } from "../lib/useShopFacts";
import { formatNumber } from "../lib/format";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

const NAV = [
    { to: "/", key: "navHome" as const },
    { to: "/products", key: "navCategories" as const },
    { to: "/products?sort=newest", key: "navNew" as const },
];

export default function Header() {
    const { t, locale, toggleLocale } = useLocale();
    const { user } = useAuth();
    const { count } = useCart();
    /* The strip states the shop's own delivery facts, not a typed figure. */
    const facts = useShopFacts();
    const method = facts.data?.shipping.methods[0];
    /*
     * One authoritative number. The strip used to read methods[0], which made
     * the same header state 1,200 on one page and 2,000 on another whenever
     * the shop had more than one delivery method: the array order is the
     * database's, not ours. The setting below is the single record the shipping
     * page, the cart and this strip all read.
     */
    const free = facts.data?.shipping.freeThresholdCents ?? 0;
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [term, setTerm] = useState("");
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        document.body.style.overflow = open ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const q = term.trim();
        if (!q) return;
        setOpen(false);
        navigate(`/products?q=${encodeURIComponent(q)}`);
    };

    return (
        <>
            {/* Announcement bar: the design pairs a coral strip with a small
                shipping line and the free-shipping threshold. */}
            <div className="bg-surface-container-low">
                <div className="container-glow flex h-9 items-center justify-center gap-3 overflow-hidden text-label-sm text-primary">
                    <Icon name="truck" />
                    <span className="truncate">{method?.description ?? t("announceShipping")}</span>
                    {facts.data && free > 0 && (
                        <>
                            <span className="hidden text-outline sm:inline" aria-hidden="true">
                                •
                            </span>
                            <span className="hidden truncate sm:inline">
                                {t("announceFree", { amount: formatNumber(free, locale) })}
                            </span>
                        </>
                    )}
                </div>
            </div>

            <header
                className={`sticky top-0 z-40 bg-surface/90 backdrop-blur-xl transition-shadow ${
                    scrolled ? "shadow-md" : "shadow-none"
                }`}
            >
                <div className="container-glow flex h-header-h items-center gap-space-md">
                    {/* Start: menu (mobile) and brand */}
                    <div className="flex min-w-0 flex-1 items-center gap-space-sm">
                        <button
                            aria-expanded={open}
                            aria-label={t("navMenu")}
                            className="ms-0 rounded-full p-2 text-on-surface transition hover:bg-surface-container lg:hidden"
                            onClick={() => setOpen((value) => !value)}
                            type="button"
                        >
                            <Icon className="text-[22px]" name={open ? "close" : "menu"} />
                        </button>

                        <Link className="flex min-w-0 items-center gap-2" to="/">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
                                <Icon className="text-[18px]" name="sparkle" />
                            </span>
                            <span className="flex min-w-0 flex-col leading-none">
                                <span className="font-latin text-[17px] font-extrabold tracking-[0.14em] text-on-surface">
                                    GLOW
                                </span>
                                {/* The full place line does not fit beside the
                                    icons at 390; the short form keeps the word
                                    whole instead of clipping it. */}
                                <span className="mt-0.5 whitespace-nowrap text-[10px] font-semibold text-on-surface-variant">
                                    <span className="sm:hidden">{t("brandPlaceShort")}</span>
                                    <span className="hidden sm:inline">{t("brandPlace")}</span>
                                </span>
                            </span>
                        </Link>
                    </div>

                    {/* Middle: pill navigation, desktop only */}
                    <nav className="hidden items-center gap-1 lg:flex" aria-label={t("navMenu")}>
                        {NAV.map((item) => (
                            <NavLink
                                className={({ isActive }) =>
                                    `rounded-full px-4 py-2 text-label-md transition ${
                                        isActive && item.to === "/"
                                            ? "bg-primary-container text-on-primary shadow-cta"
                                            : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                                    }`
                                }
                                end={item.to === "/"}
                                key={item.to}
                                to={item.to}
                            >
                                {t(item.key)}
                            </NavLink>
                        ))}
                    </nav>

                    {/* End: search, locale, account, bag */}
                    <div className="flex flex-1 items-center justify-end gap-1">
                        <form className="hidden md:block" onSubmit={submit} role="search">
                            <label className="flex h-10 w-56 items-center gap-2 rounded-full bg-surface-container-low px-4 text-on-surface-variant focus-within:bg-surface-container">
                                <Icon className="text-[18px]" name="search" />
                                <input
                                    aria-label={t("navSearch")}
                                    className="w-full bg-transparent text-body-sm text-on-surface outline-none placeholder:text-outline"
                                    onChange={(event) => setTerm(event.target.value)}
                                    placeholder={t("navSearch")}
                                    value={term}
                                />
                            </label>
                        </form>

                        <button
                            aria-label={t("navSearch")}
                            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container md:hidden"
                            onClick={() => setOpen(true)}
                            type="button"
                        >
                            <Icon className="text-[20px]" name="search" />
                        </button>

                        <button
                            className="hidden rounded-full px-3 py-2 text-label-sm text-on-surface-variant transition hover:bg-surface-container sm:block"
                            onClick={toggleLocale}
                            type="button"
                        >
                            {t("localeSwitch")}
                        </button>

                        <Link
                            aria-label={t("navWishlist")}
                            className="hidden rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container sm:block"
                            to="/account/wishlist"
                        >
                            <Icon className="text-[20px]" name="heart" />
                        </Link>

                        <Link
                            aria-label={t("navAccount")}
                            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container"
                            to={user ? "/account" : "/login"}
                        >
                            <Icon className="text-[20px]" name="user" />
                        </Link>

                        <Link
                            aria-label={t("navCart")}
                            className="relative rounded-full p-2 text-on-surface transition hover:bg-surface-container"
                            to="/cart"
                        >
                            <Icon className="text-[20px]" name="bag" />
                            {count > 0 && (
                                <span className="absolute end-0 top-0.5 grid h-4 min-w-4 place-items-center whitespace-nowrap rounded-full bg-primary px-1 font-latin text-[10px] font-bold leading-none text-on-primary">
                                    {count}
                                </span>
                            )}
                        </Link>
                    </div>
                </div>
            </header>

            {/* Mobile drawer */}
            {open && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        aria-label={t("navClose")}
                        className="absolute inset-0 bg-on-surface/30 backdrop-blur-sm"
                        onClick={() => setOpen(false)}
                        type="button"
                    />
                    <div className="absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col gap-space-lg bg-surface p-gutter shadow-xl">
                        <div className="flex items-center justify-between">
                            <span className="font-latin text-[16px] font-extrabold tracking-[0.14em]">
                                GLOW
                            </span>
                            <button
                                aria-label={t("navClose")}
                                className="rounded-full p-2 text-on-surface-variant"
                                onClick={() => setOpen(false)}
                                type="button"
                            >
                                <Icon name="close" />
                            </button>
                        </div>

                        <form onSubmit={submit} role="search">
                            <label className="flex h-11 items-center gap-2 rounded-full bg-surface-container-low px-4">
                                <Icon className="text-[18px] text-on-surface-variant" name="search" />
                                <input
                                    aria-label={t("navSearch")}
                                    className="w-full bg-transparent text-body-md outline-none placeholder:text-outline"
                                    onChange={(event) => setTerm(event.target.value)}
                                    placeholder={t("navSearch")}
                                    value={term}
                                />
                            </label>
                        </form>

                        <nav className="flex flex-col" aria-label={t("navMenu")}>
                            {NAV.map((item) => (
                                <NavLink
                                    className="rounded-xl px-3 py-3 text-headline-sm text-on-surface transition hover:bg-surface-container"
                                    key={item.to}
                                    onClick={() => setOpen(false)}
                                    to={item.to}
                                >
                                    {t(item.key)}
                                </NavLink>
                            ))}
                        </nav>

                        <div className="flex flex-col border-t border-outline-variant pt-space-sm">
                            <Link
                                className="flex items-center gap-2 rounded-xl px-3 py-3 text-body-md text-on-surface-variant transition hover:bg-surface-container"
                                onClick={() => setOpen(false)}
                                to="/cart"
                            >
                                <Icon className="text-[18px]" name="bag" />
                                {t("navCart")}
                                {count > 0 && <span className="ms-auto text-label-sm text-primary">{count}</span>}
                            </Link>
                            <Link
                                className="flex items-center gap-2 rounded-xl px-3 py-3 text-body-md text-on-surface-variant transition hover:bg-surface-container"
                                onClick={() => setOpen(false)}
                                to="/account/wishlist"
                            >
                                <Icon className="text-[18px]" name="heart" />
                                {t("navWishlist")}
                            </Link>
                            <Link
                                className="flex items-center gap-2 rounded-xl px-3 py-3 text-body-md text-on-surface-variant transition hover:bg-surface-container"
                                onClick={() => setOpen(false)}
                                to={user ? "/account" : "/login"}
                            >
                                <Icon className="text-[18px]" name="user" />
                                {user ? t("navAccount") : t("authSignIn")}
                            </Link>
                        </div>

                        <div className="mt-auto flex items-center justify-between border-t border-outline-variant pt-space-md">
                            <button
                                className="btn-ghost"
                                onClick={toggleLocale}
                                type="button"
                            >
                                {t("localeSwitch")}
                            </button>
                            <span className="text-label-sm text-on-surface-variant">
                                {locale === "ar" ? "العربية" : "English"}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
