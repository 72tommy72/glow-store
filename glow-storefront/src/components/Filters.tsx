import { useLocale } from "../i18n";
import type { ReactNode } from "react";
import type { Brand, Category } from "../lib/api";
import { brandNameEn, categoryNameEn } from "../lib/catalogue";
import Icon from "./Icon";
import PriceRange from "./PriceRange";

export interface FilterState {
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    inStock?: boolean;
}

const RATINGS = [4, 3];

interface FiltersProps {
    value: FilterState;
    categories: Category[];
    brands: Brand[];
    /** True once at least one product carries a rating; false hides the block. */
    hasRatings?: boolean;
    /** Highest price in the catalogue, used as the top of the slider. */
    priceCeiling: number;
    onChange: (next: FilterState) => void;
    onClear: () => void;
    /** Sort control lives in the same bar, so the toolbar reads as one row. */
    sort?: ReactNode;
}

/**
 * The catalogue toolbar, sitting above the grid.
 *
 * It used to be a rail down the side, which pushed the products into a narrow
 * column and hid every control behind a scroll. Above the grid, the same
 * filters cost one row and the pieces get the full width.
 *
 * Every control still maps to a real query parameter on GET /product
 * (category, brand, minPrice, maxPrice, minRating), so the filtering happens in
 * the database rather than over a client-side copy of the catalogue.
 *
 * The designs also show size and colour filters. The product model has no
 * variants, so there is nothing behind them; they are left out rather than
 * rendered as controls that would silently do nothing.
 *
 * The rating block follows the same rule, but from the data instead of a
 * decision: while no product has a rating it can only return an empty grid, so
 * it stays hidden, and it appears on its own the first time a review lands.
 */
export default function Filters({
    value,
    categories,
    brands,
    hasRatings = false,
    priceCeiling,
    onChange,
    onClear,
    sort,
}: FiltersProps) {
    const { t, locale } = useLocale();
    const label = (item: Category | Brand) =>
        locale === "en"
            ? ((item as Category).slug && categoryNameEn[item._id]) || brandNameEn[item._id] || item.name
            : item.name;

    const activeCount = Object.values(value).filter((entry) => entry !== undefined && entry !== false)
        .length;

    /* One brand means one chip that filters nothing: the block only earns its
       place once the shop stocks more than one. */
    const showBrands = brands.length > 1;

    return (
        <section
            aria-label={t("filters")}
            className="flex flex-col gap-space-md rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-space-md shadow-sm md:p-space-lg"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
                    <Icon name="filter" />
                    {t("filters")}
                    {activeCount > 0 && (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-label-sm text-on-primary">
                            {activeCount}
                        </span>
                    )}
                </h2>

                <div className="flex items-center gap-2">
                    {sort}
                    <button
                        className="btn-ghost text-label-sm"
                        disabled={activeCount === 0}
                        onClick={onClear}
                        type="button"
                    >
                        {t("filterClear")}
                    </button>
                </div>
            </div>

            {/* Categories: one scrolling row of pills, with the fade at the edge
                saying there is more of it than fits. */}
            <div className="relative">
                <div
                    className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
                    role="group"
                    aria-label={t("filterCategory")}
                >
                    <button
                        aria-pressed={!value.category}
                        className={`shrink-0 rounded-full px-4 py-2 text-label-md transition ${
                            !value.category
                                ? "bg-primary text-on-primary shadow-cta"
                                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                        }`}
                        onClick={() => onChange({ ...value, category: undefined })}
                        type="button"
                    >
                        {t("allCategories")}
                    </button>

                    {categories.map((category) => {
                        const selected = value.category === category._id;
                        return (
                            <button
                                aria-pressed={selected}
                                className={`shrink-0 rounded-full px-4 py-2 text-label-md transition ${
                                    selected
                                        ? "bg-primary text-on-primary shadow-cta"
                                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                                }`}
                                key={category._id}
                                onClick={() =>
                                    onChange({ ...value, category: selected ? undefined : category._id })
                                }
                                type="button"
                            >
                                {label(category)}
                            </button>
                        );
                    })}
                </div>
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 end-0 w-10 bg-gradient-to-l from-surface-container-lowest to-transparent"
                />
            </div>

            <div className="flex flex-col gap-space-md md:flex-row md:items-center md:gap-space-lg">
                <div className="min-w-0 flex-1">
                    <PriceRange
                        max={priceCeiling}
                        min={0}
                        onCommit={(minPrice, maxPrice) => onChange({ ...value, minPrice, maxPrice })}
                        valueMax={value.maxPrice}
                        valueMin={value.minPrice}
                    />
                </div>

                {showBrands && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-label-sm text-on-surface-variant">{t("filterBrand")}</span>
                        {brands.map((brand) => {
                            const selected = value.brand === brand._id;
                            return (
                                <button
                                    aria-pressed={selected}
                                    className={`rounded-full px-3 py-1.5 text-label-md transition ${
                                        selected
                                            ? "bg-primary text-on-primary"
                                            : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                                    }`}
                                    key={brand._id}
                                    onClick={() =>
                                        onChange({ ...value, brand: selected ? undefined : brand._id })
                                    }
                                    type="button"
                                >
                                    {label(brand)}
                                </button>
                            );
                        })}
                    </div>
                )}

                {hasRatings && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-label-sm text-on-surface-variant">{t("filterRating")}</span>
                        {RATINGS.map((rating) => {
                            const selected = value.minRating === rating;
                            return (
                                <button
                                    aria-pressed={selected}
                                    className={`rounded-full px-3 py-1.5 text-label-md transition ${
                                        selected
                                            ? "bg-primary text-on-primary"
                                            : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                                    }`}
                                    key={rating}
                                    onClick={() =>
                                        onChange({ ...value, minRating: selected ? undefined : rating })
                                    }
                                    type="button"
                                >
                                    {t("ratingAndUp", { n: rating })}
                                </button>
                            );
                        })}
                    </div>
                )}

                <label className="flex shrink-0 cursor-pointer items-center justify-between gap-3 rounded-full bg-surface-container-low px-4 py-2 text-label-md text-on-surface">
                    {t("filterStock")}
                    {/* The knob moves on `inset-inline-start`, so it slides toward
                        the logical end in RTL and toward the physical right in LTR
                        with no direction-specific class. */}
                    <span className="relative inline-flex h-6 w-11">
                        <input
                            checked={Boolean(value.inStock)}
                            className="peer sr-only"
                            onChange={(event) =>
                                onChange({ ...value, inStock: event.target.checked || undefined })
                            }
                            type="checkbox"
                        />
                        <span className="absolute inset-0 rounded-full bg-surface-container-high transition-colors peer-checked:bg-secondary" />
                        <span className="pointer-events-none absolute top-0.5 h-5 w-5 rounded-full bg-surface-container-lowest shadow-sm transition-[inset-inline-start] duration-200 [inset-inline-start:0.125rem] peer-checked:[inset-inline-start:calc(100%-1.375rem)]" />
                    </span>
                </label>
            </div>
        </section>
    );
}
