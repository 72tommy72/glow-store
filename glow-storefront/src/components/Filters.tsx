import { useLocale } from "../i18n";
import { formatPrice } from "../lib/format";
import type { Brand, Category } from "../lib/api";
import { brandNameEn, categoryNameEn } from "../lib/catalogue";
import Icon from "./Icon";

export interface FilterState {
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    inStock?: boolean;
}

const PRICE_STEPS = [
    { label: "0 – 750", min: 0, max: 750 },
    { label: "750 – 1,200", min: 750, max: 1200 },
    { label: "1,200 – 1,800", min: 1200, max: 1800 },
    { label: "1,800+", min: 1800, max: undefined },
];

const RATINGS = [4, 3];

interface FiltersProps {
    value: FilterState;
    categories: Category[];
    brands: Brand[];
    /** True once at least one product carries a rating; false hides the block. */
    hasRatings?: boolean;
    onChange: (next: FilterState) => void;
    onClear: () => void;
}

/**
 * Filter rail.
 *
 * Every control here maps to a real query parameter on GET /product
 * (category, brand, minPrice, maxPrice, minRating), so the filtering happens in
 * the database rather than over a client-side copy of the catalogue.
 *
 * The designs also show size and colour filters. The product model has no
 * variants, so there is nothing behind them; they are left out rather than
 * rendered as controls that would silently do nothing. See the phase 2 list.
 *
 * The rating block follows the same rule, but from the data instead of a
 * decision: while no product has a rating it can only return an empty grid, so
 * it stays hidden, and it appears on its own the first time a review lands.
 * The caller decides that from the catalogue (`hasRatings`), not this file.
 */
export default function Filters({ value, categories, brands, hasRatings = false, onChange, onClear }: FiltersProps) {
    const { t, locale } = useLocale();
    const label = (item: Category | Brand) =>
        locale === "en"
            ? ((item as Category).slug && categoryNameEn[item._id]) || brandNameEn[item._id] || item.name
            : item.name;

    const activeCount = Object.values(value).filter((entry) => entry !== undefined && entry !== false)
        .length;

    return (
        <div className="flex flex-col gap-space-lg">
            <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
                    <Icon name="filter" />
                    {t("filters")}
                    {activeCount > 0 && (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-label-sm text-on-primary">
                            {activeCount}
                        </span>
                    )}
                </h2>
                <button className="btn-ghost text-label-sm" onClick={onClear} type="button">
                    {t("filterClear")}
                </button>
            </div>

            <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-label-lg text-on-surface">{t("filterCategory")}</legend>
                <button
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-start text-body-md transition ${
                        !value.category
                            ? "bg-surface-container text-on-surface"
                            : "text-on-surface-variant hover:bg-surface-container-low"
                    }`}
                    onClick={() => onChange({ ...value, category: undefined })}
                    type="button"
                >
                    {t("allCategories")}
                </button>
                {categories.map((category) => (
                    <button
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-start text-body-md transition ${
                            value.category === category._id
                                ? "bg-primary-container/15 text-primary"
                                : "text-on-surface-variant hover:bg-surface-container-low"
                        }`}
                        key={category._id}
                        onClick={() => onChange({ ...value, category: category._id })}
                        type="button"
                    >
                        <span className="truncate">{label(category)}</span>
                        {value.category === category._id && <Icon className="text-[16px]" name="check" />}
                    </button>
                ))}
            </fieldset>

            <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-label-lg text-on-surface">{t("filterPrice")}</legend>
                {PRICE_STEPS.map((step) => {
                    const selected = value.minPrice === step.min && value.maxPrice === step.max;
                    return (
                        <button
                            className={`flex items-center justify-between rounded-xl px-3 py-2 text-start text-body-md transition ${
                                selected
                                    ? "bg-primary-container/15 text-primary"
                                    : "text-on-surface-variant hover:bg-surface-container-low"
                            }`}
                            key={step.label}
                            onClick={() =>
                                onChange({
                                    ...value,
                                    minPrice: selected ? undefined : step.min,
                                    maxPrice: selected ? undefined : step.max,
                                })
                            }
                            type="button"
                        >
                            <span dir="ltr">
                                {formatPrice(step.min, locale).replace(
                                    locale === "ar" ? " ج.م" : " EGP",
                                    ""
                                )}
                                {step.max
                                    ? ` – ${formatPrice(step.max, locale).replace(
                                          locale === "ar" ? " ج.م" : " EGP",
                                          ""
                                      )}`
                                    : "+"}
                            </span>
                            {selected && <Icon className="text-[16px]" name="check" />}
                        </button>
                    );
                })}
            </fieldset>

            {hasRatings && (
                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-label-lg text-on-surface">{t("filterRating")}</legend>
                    {RATINGS.map((rating) => {
                    const selected = value.minRating === rating;
                    return (
                        <button
                            className={`flex items-center justify-between rounded-xl px-3 py-2 text-start text-body-md transition ${
                                selected
                                    ? "bg-primary-container/15 text-primary"
                                    : "text-on-surface-variant hover:bg-surface-container-low"
                            }`}
                            key={rating}
                            onClick={() =>
                                onChange({ ...value, minRating: selected ? undefined : rating })
                            }
                            type="button"
                        >
                                {t("ratingAndUp", { n: rating })}
                                {selected && <Icon className="text-[16px]" name="check" />}
                            </button>
                        );
                    })}
                </fieldset>
            )}

            {brands.length > 0 && (
                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-label-lg text-on-surface">{t("filterBrand")}</legend>
                    {brands.map((brand) => {
                        const selected = value.brand === brand._id;
                        return (
                            <button
                                className={`flex items-center justify-between rounded-xl px-3 py-2 text-start text-body-md transition ${
                                    selected
                                        ? "bg-primary-container/15 text-primary"
                                        : "text-on-surface-variant hover:bg-surface-container-low"
                                }`}
                                key={brand._id}
                                onClick={() =>
                                    onChange({ ...value, brand: selected ? undefined : brand._id })
                                }
                                type="button"
                            >
                                <span className="truncate">{label(brand)}</span>
                                {selected && <Icon className="text-[16px]" name="check" />}
                            </button>
                        );
                    })}
                </fieldset>
            )}

            <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-container-low px-3 py-3 text-body-md text-on-surface">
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
    );
}
