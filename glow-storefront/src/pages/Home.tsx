import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { useLocale } from "../i18n";
import { api } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { categoryNameEn } from "../lib/catalogue";
import { categoryImage, pageImage } from "../design/images";

/**
 * Every image on this page comes from the manifest, by slot name. The manifest
 * refuses to load if two slots on the same page resolve to the same file, so a
 * category tile cannot quietly become a second copy of a product photograph.
 */
const HERO = pageImage("home", "hero") ?? "";
const EDITORIAL = pageImage("home", "editorial") ?? "";
const SCENT = pageImage("home", "editorial:perfume-candles") ?? "";

/**
 * The home page navigates by group rather than by eleven flat tiles. The order
 * is the order a customer shops in: what the store is known for, then the scent
 * shelf, then care, then gifts.
 */
const CATEGORY_GROUPS: { label: string; slugs: string[] }[] = [
    { label: "groupEssentials", slugs: ["bags", "accessories", "makeup", "skincare"] },
    { label: "groupScent", slugs: ["perfume", "candles-incense"] },
    { label: "groupCare", slugs: ["tools", "hair", "body", "nails"] },
    { label: "groupGifts", slugs: ["gifts-sets"] },
];

function SectionHead({
    eyebrow,
    title,
    body,
    href,
}: {
    eyebrow?: string;
    title: string;
    body?: string;
    href?: string;
}) {
    const { t } = useLocale();
    return (
        <div className="mb-space-lg flex flex-wrap items-end justify-between gap-space-md">
            <div className="max-w-[46ch]">
                {eyebrow && (
                    <p className="mb-1 text-label-sm text-secondary">{eyebrow}</p>
                )}
                <h2 className="text-headline-lg text-on-surface">{title}</h2>
                {body && <p className="mt-1 text-body-md text-on-surface-variant">{body}</p>}
            </div>
            {href && (
                <Link
                    className="group inline-flex items-center gap-1 text-label-md text-primary"
                    to={href}
                >
                    {t("viewAll")}
                    <Icon
                        className="text-[16px] transition-transform group-hover:-translate-x-1"
                        name="arrow"
                    />
                </Link>
            )}
        </div>
    );
}

export default function Home() {
    const { t, locale } = useLocale();

    const categories = useAsync((signal) => api.categories(signal), []);
    const newest = useAsync((signal) => api.products({ limit: 8, sort: "newest" }, signal), []);
    const best = useAsync((signal) => api.products({ limit: 4, sort: "rating" }, signal), []);
    const scentCategory = (categories.data ?? []).find((category) => category.slug === "perfume");

    const categoryLabel = (id: string, fallback: string) =>
        locale === "en" ? (categoryNameEn[id] ?? fallback) : fallback;

    return (
        <div className="flex flex-col gap-space-xl pb-space-xl">
            {/* ---------------------------------------------------------------- Hero */}
            <section className="container-glow pt-space-md">
                <div className="relative overflow-hidden rounded-3xl shadow-lg">
                    <img
                        alt={t("heroTitle")}
                        className="h-[440px] w-full object-cover object-[50%_28%] md:h-[560px]"
                        src={HERO}
                    />
                    {/* The scrim runs from the logical start so the copy stays on
                        the reading side in both directions. */}
                    {/* Two scrims: one from the reading edge so the copy always
                        sits on the darkest part, one from the bottom so the CTA
                        row never lands on a bright patch of sky. */}
                    <div className="absolute inset-0 bg-gradient-to-l from-on-surface/55 via-on-surface/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-on-surface/55 to-transparent" />
                    <div className="absolute inset-0 flex flex-col justify-end gap-space-md p-gutter md:max-w-[34rem] md:p-space-xl">
                        <span className="chip w-fit bg-surface-container-lowest/90 text-primary backdrop-blur">
                            {t("heroEyebrow")}
                        </span>
                        <h1 className="text-[34px] font-extrabold leading-[1.15] tracking-[-0.02em] text-surface-container-lowest md:text-[46px]">
                            {t("heroTitle")}
                        </h1>
                        <p className="max-w-[38ch] text-body-lg text-surface-container-lowest/90">
                            {t("heroBody")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Link className="btn-primary" to="/products">
                                {t("heroCta")}
                                <Icon className="text-[16px]" name="arrow" />
                            </Link>
                            <Link
                                className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest/90 px-6 py-3 text-label-lg text-on-surface backdrop-blur transition hover:bg-surface-container-lowest"
                                to="/products?sort=newest"
                            >
                                {t("heroCtaSecondary")}
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ------------------------------------------------------------ Categories */}
            <section className="container-glow flex flex-col gap-space-lg">
                <SectionHead
                    body={t("categoriesBody")}
                    href="/products"
                    title={t("categoriesTitle")}
                />
                {CATEGORY_GROUPS.map((group) => {
                    const items = group.slugs.flatMap((slug) =>
                        (categories.data ?? []).filter((category) => category.slug === slug)
                    );
                    if (items.length === 0) return null;
                    return (
                        <div className="flex flex-col gap-space-sm" key={group.label}>
                            <h3 className="text-label-lg text-on-surface-variant">
                                {t(group.label as Parameters<typeof t>[0])}
                            </h3>
                            <div
                                className={`grid gap-space-sm md:gap-space-md ${
                                    items.length >= 4
                                        ? "grid-cols-2 md:grid-cols-4"
                                        : items.length === 2
                                          ? "grid-cols-2"
                                          : "grid-cols-1"
                                }`}
                            >
                                {items.map((category) => (
                                    <Link
                                        className="group relative overflow-hidden rounded-2xl shadow-sm transition hover:shadow-md"
                                        key={category._id}
                                        to={`/products?category=${category._id}`}
                                    >
                                        <img
                                            alt={categoryLabel(category._id, category.name)}
                                            className={`w-full object-cover transition duration-700 group-hover:scale-105 ${
                                                items.length === 1 ? "h-48 md:h-64" : "h-40 md:h-52"
                                            }`}
                                            loading="lazy"
                                            src={categoryImage(category.slug) ?? category.image?.url ?? ""}
                                        />
                                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-on-surface/75 to-transparent p-space-sm pt-space-lg text-label-lg text-surface-container-lowest">
                                            {categoryLabel(category._id, category.name)}
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* -------------------------------------------------- Perfume and candles */}
            <section className="container-glow">
                <div className="grid overflow-hidden rounded-3xl bg-surface-container md:grid-cols-2">
                    <div className="flex flex-col justify-center gap-space-md p-gutter md:p-space-xl">
                        <p className="text-label-sm text-secondary">{t("scentEyebrow")}</p>
                        <h2 className="text-headline-lg text-on-surface">{t("scentTitle")}</h2>
                        <p className="max-w-[42ch] text-body-md text-on-surface-variant">
                            {t("scentBody")}
                        </p>
                        <Link
                            className="btn-secondary w-fit"
                            to={scentCategory ? `/products?category=${scentCategory._id}` : "/products"}
                        >
                            {t("scentCta")}
                            <Icon className="text-[16px]" name="arrow" />
                        </Link>
                    </div>
                    <img
                        alt={t("scentTitle")}
                        className="h-72 w-full object-cover md:h-[440px]"
                        loading="lazy"
                        src={SCENT}
                    />
                </div>
            </section>

            {/* --------------------------------------------------------------- New in */}
            <section className="container-glow">
                <SectionHead
                    body={t("newBody")}
                    eyebrow={t("navNew")}
                    href="/products?sort=newest"
                    title={t("newTitle")}
                />
                {newest.loading && !newest.data ? (
                    <div className="grid grid-cols-2 gap-space-md md:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div className="media-4-5 animate-pulse rounded-xl bg-surface-container" key={index} />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-space-md md:grid-cols-4">
                        {(newest.data?.items ?? []).slice(0, 8).map((product, index) => (
                            <ProductCard key={product._id} priority={index < 4} product={product} />
                        ))}
                    </div>
                )}
            </section>

            {/* ------------------------------------------------------------ Editorial */}
            <section className="container-glow">
                <div className="grid overflow-hidden rounded-3xl bg-surface-container md:grid-cols-2">
                    {/* Fixed height on both breakpoints: the source is portrait,
                        and letting it drive the row height made the text panel
                        three times taller than its content. */}
                    <img
                        alt={t("editorialTitle")}
                        className="h-72 w-full object-cover md:h-[440px]"
                        loading="lazy"
                        src={EDITORIAL}
                    />
                    <div className="flex flex-col justify-center gap-space-md p-gutter md:p-space-xl">
                        <p className="text-label-sm text-secondary">{t("editorialEyebrow")}</p>
                        <h2 className="text-headline-lg text-on-surface">{t("editorialTitle")}</h2>
                        <p className="max-w-[42ch] text-body-md text-on-surface-variant">
                            {t("editorialBody")}
                        </p>
                        <Link className="btn-secondary w-fit" to="/products">
                            {t("editorialCta")}
                            <Icon className="text-[16px]" name="arrow" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* --------------------------------------------------------- Best sellers */}
            <section className="container-glow">
                <SectionHead
                    body={t("bestBody")}
                    href="/products?sort=rating"
                    title={t("bestTitle")}
                />
                <div className="grid grid-cols-2 gap-space-md md:grid-cols-4">
                    {(best.data?.items ?? []).map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))}
                </div>
            </section>

            {/* ------------------------------------------------------------- Promises */}
            <section className="container-glow">
                <div className="grid gap-space-md md:grid-cols-3">
                    {[
                        { icon: "truck" as const, title: t("promise1Title"), body: t("promise1Body") },
                        { icon: "refresh" as const, title: t("promise2Title"), body: t("promise2Body") },
                        { icon: "shield" as const, title: t("promise3Title"), body: t("promise3Body") },
                    ].map((item) => (
                        <div className="card-soft flex items-start gap-space-sm p-space-md" key={item.title}>
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
                                <Icon className="text-[20px]" name={item.icon} />
                            </span>
                            <div>
                                <h3 className="text-label-lg text-on-surface">{item.title}</h3>
                                <p className="mt-0.5 text-body-sm text-on-surface-variant">{item.body}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
