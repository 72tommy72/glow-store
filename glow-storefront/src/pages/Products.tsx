import { useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Filters, { type FilterState } from "../components/Filters";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { useLocale } from "../i18n";
import { api, type SortKey } from "../lib/api";
import { useAsync } from "../lib/useAsync";

interface SortOption {
    key: SortKey;
    labelKey: "sortNewest" | "sortPriceAsc" | "sortPriceDesc" | "sortRating";
    /** Rating order needs rated products to mean anything. */
    needsRatings?: boolean;
}

const SORTS: SortOption[] = [
    { key: "newest", labelKey: "sortNewest" },
    { key: "price-asc", labelKey: "sortPriceAsc" },
    { key: "price-desc", labelKey: "sortPriceDesc" },
    { key: "rating", labelKey: "sortRating", needsRatings: true },
];

const PAGE_SIZE = 9;

/** The slider's ceiling: the dearest piece, rounded up to a readable step. */
const ceilingOf = (price: number | undefined): number => {
    if (!price || !Number.isFinite(price)) return 5000;
    return Math.max(500, Math.ceil(price / 500) * 500);
};

const asNumber = (value: string | null): number | undefined => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
};

export default function Products() {
    const { t } = useLocale();
    const [params, setParams] = useSearchParams();

    /**
     * Filter state lives in the URL, so a filtered view is shareable and the
     * browser's back button steps through filters. The API does the filtering;
     * this is only the address of the current view.
     */
    const filters: FilterState = useMemo(
        () => ({
            category: params.get("category") ?? undefined,
            brand: params.get("brand") ?? undefined,
            minPrice: asNumber(params.get("minPrice")),
            maxPrice: asNumber(params.get("maxPrice")),
            minRating: asNumber(params.get("minRating")),
            inStock: params.get("inStock") === "1" || undefined,
        }),
        [params]
    );

    const requestedSort = (params.get("sort") as SortKey | null) ?? "newest";
    const page = Math.max(1, asNumber(params.get("page")) ?? 1);
    const keyword = params.get("q") ?? undefined;

    const patch = useCallback(
        (next: Record<string, string | undefined>) => {
            const merged = new URLSearchParams(params);
            Object.entries(next).forEach(([key, value]) => {
                if (value === undefined || value === "") merged.delete(key);
                else merged.set(key, value);
            });
            if (!("page" in next)) merged.delete("page");
            setParams(merged, { replace: true });
        },
        [params, setParams]
    );

    const applyFilters = useCallback(
        (next: FilterState) => {
            patch({
                category: next.category,
                brand: next.brand,
                minPrice: next.minPrice !== undefined ? String(next.minPrice) : undefined,
                maxPrice: next.maxPrice !== undefined ? String(next.maxPrice) : undefined,
                minRating: next.minRating !== undefined ? String(next.minRating) : undefined,
                inStock: next.inStock ? "1" : undefined,
            });
        },
        [patch]
    );

    const clearFilters = useCallback(() => {
        const next = new URLSearchParams();
        if (keyword) next.set("q", keyword);
        setParams(next, { replace: true });
    }, [keyword, setParams]);

    const categories = useAsync((signal) => api.categories(signal), []);
    const brands = useAsync((signal) => api.brands(signal), []);

    /* One cheap probe decides whether the rating filter and the rating order
       are worth showing: ask for a single product rated at least one star. The
       shop seeds no reviews, so today the answer is none and both stay out of
       the toolbar; the day a review exists they come back with no code change. */
    const rated = useAsync((signal) => api.products({ limit: 1, minRating: 1 }, signal), []);
    const hasRatings = (rated.data?.meta.total ?? rated.data?.items.length ?? 0) > 0;

    /* The dearest piece sets the top of the price slider. */
    const dearest = useAsync((signal) => api.products({ limit: 1, sort: "price-desc" }, signal), []);
    const priceCeiling = ceilingOf(dearest.data?.items[0]?.price);

    const sortOptions = SORTS.filter((option) => !option.needsRatings || hasRatings);
    /* A link or an old bookmark can still say sort=rating; without reviews that
       order is arbitrary, so the page shows the default instead. */
    const sort = sortOptions.some((option) => option.key === requestedSort) ? requestedSort : "newest";

    const products = useAsync(
        (signal) =>
            api.products(
                {
                    page,
                    limit: PAGE_SIZE,
                    category: filters.category,
                    brand: filters.brand,
                    minPrice: filters.minPrice,
                    maxPrice: filters.maxPrice,
                    minRating: filters.minRating,
                    keyword,
                    sort,
                },
                signal
            ),
        [
            page,
            filters.category,
            filters.brand,
            filters.minPrice,
            filters.maxPrice,
            filters.minRating,
            keyword,
            sort,
        ]
    );

    const total = products.data?.meta.total ?? products.data?.items.length ?? 0;
    const totalPages = products.data?.meta.totalPages ?? products.data?.meta.pages ?? 1;

    return (
        <div className="container-glow flex flex-col gap-space-lg py-space-lg">
            {/* ------------------------------------------------------------ Heading */}
            <nav aria-label={t("navMenu")} className="flex items-center gap-1 text-label-sm text-on-surface-variant">
                <Link className="hover:text-primary" to="/">
                    {t("crumbHome")}
                </Link>
                <Icon className="text-[12px] text-outline" name="chevron" />
                <span className="text-on-surface">{keyword ? t("resultsFor") : t("listingTitle")}</span>
            </nav>

            <header className="flex flex-wrap items-end justify-between gap-space-md">
                <div>
                    <h1 className="text-[26px] font-bold leading-tight text-on-surface md:text-[34px]">
                        {keyword ? `«${keyword}»` : t("listingTitle")}
                    </h1>
                    <p className="mt-1 max-w-[48ch] text-body-md text-on-surface-variant">
                        {t("listingBody")}
                    </p>
                </div>

                <p className="text-label-md text-on-surface-variant">
                    {t("resultsCount", { n: total })}
                </p>
            </header>

            <Filters
                brands={brands.data ?? []}
                categories={categories.data ?? []}
                hasRatings={hasRatings}
                onChange={applyFilters}
                onClear={clearFilters}
                priceCeiling={priceCeiling}
                sort={
                    <label className="flex items-center gap-2 rounded-full bg-surface-container-low px-4 py-2">
                        <span className="text-label-sm text-on-surface-variant">{t("sortLabel")}</span>
                        <select
                            aria-label={t("sortLabel")}
                            className="bg-transparent text-label-md text-on-surface outline-none"
                            onChange={(event) => patch({ sort: event.target.value })}
                            value={sort}
                        >
                            {sortOptions.map((option) => (
                                <option key={option.key} value={option.key}>
                                    {t(option.labelKey)}
                                </option>
                            ))}
                        </select>
                    </label>
                }
                value={filters}
            />

            {/* ------------------------------------------------------------ Grid */}
            {products.error ? (
                <div className="card-soft flex flex-col items-center gap-space-sm p-space-xl text-center">
                    <Icon className="text-[28px] text-error" name="close" />
                    <h2 className="text-headline-sm text-on-surface">{t("errorTitle")}</h2>
                    <p className="text-body-sm text-on-surface-variant">{t("errorBody")}</p>
                    <button className="btn-secondary" onClick={products.reload} type="button">
                        {t("retry")}
                    </button>
                </div>
            ) : products.loading && !products.data ? (
                <div className="grid grid-cols-2 gap-space-md md:grid-cols-3 xl:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, index) => (
                        <div className="media-4-5 animate-pulse rounded-xl bg-surface-container" key={index} />
                    ))}
                </div>
            ) : (products.data?.items.length ?? 0) === 0 ? (
                <div className="card-soft flex flex-col items-center gap-space-sm p-space-xl text-center">
                    <Icon className="text-[28px] text-outline" name="search" />
                    <h2 className="text-headline-sm text-on-surface">{t("emptyTitle")}</h2>
                    <p className="text-body-sm text-on-surface-variant">{t("emptyBody")}</p>
                    <button className="btn-secondary" onClick={clearFilters} type="button">
                        {t("filterClear")}
                    </button>
                </div>
            ) : (
                <>
                    <div
                        className={`grid grid-cols-2 gap-space-md md:grid-cols-3 xl:grid-cols-4 ${
                            products.loading ? "opacity-60 transition-opacity" : ""
                        }`}
                    >
                        {(products.data?.items ?? []).map((product, index) => (
                            <ProductCard key={product._id} priority={index < 3} product={product} />
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <nav className="mt-space-lg flex items-center justify-center gap-2">
                            <button
                                className="btn-ghost"
                                disabled={page <= 1}
                                onClick={() => patch({ page: String(page - 1) })}
                                type="button"
                            >
                                {/* The chevron mirrors with the document; rotating the
                                    wrapper flips it back so "previous" points backwards
                                    in both directions. */}
                                <span className="inline-flex rotate-180">
                                    <Icon className="text-[16px]" name="chevron" />
                                </span>
                                {t("prevPage")}
                            </button>
                            <span className="text-label-md text-on-surface-variant">
                                {page} / {totalPages}
                            </span>
                            <button
                                className="btn-ghost"
                                disabled={page >= totalPages}
                                onClick={() => patch({ page: String(page + 1) })}
                                type="button"
                            >
                                {t("nextPage")}
                                <Icon className="text-[16px]" name="chevron" />
                            </button>
                        </nav>
                    )}
                </>
            )}
        </div>
    );
}
