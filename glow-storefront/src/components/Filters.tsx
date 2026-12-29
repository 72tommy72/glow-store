import { useLocale } from "../i18n";
import type { Brand, Category } from "../lib/api";
import { brandNameEn, categoryNameEn } from "../lib/catalogue";
import Dropdown, { type DropdownOption } from "./Dropdown";
import Icon from "./Icon";

export interface FilterState {
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    inStock?: boolean;
}

/** Everything is "no filter"; the price list is the one thing to change here. */
const ALL = "all";

const PRICE_BANDS: Array<{ value: string; min?: number; max?: number; ar: string; en: string }> = [
    { value: ALL, ar: "كل الأسعار", en: "Any price" },
    { value: "0-500", min: 0, max: 500, ar: "أقل من 500 ج.م", en: "Under 500 EGP" },
    { value: "500-1000", min: 500, max: 1000, ar: "500 – 1,000 ج.م", en: "500 – 1,000 EGP" },
    { value: "1000-1500", min: 1000, max: 1500, ar: "1,000 – 1,500 ج.م", en: "1,000 – 1,500 EGP" },
    { value: "1500-2000", min: 1500, max: 2000, ar: "1,500 – 2,000 ج.م", en: "1,500 – 2,000 EGP" },
    { value: "2000-2500", min: 2000, max: 2500, ar: "2,000 – 2,500 ج.م", en: "2,000 – 2,500 EGP" },
    { value: "2500-", min: 2500, ar: "أكثر من 2,500 ج.م", en: "Over 2,500 EGP" },
];

const RATINGS = [4, 3];

interface FiltersProps {
    value: FilterState;
    categories: Category[];
    brands: Brand[];
    /** True once at least one product carries a rating; false hides the block. */
    hasRatings?: boolean;
    /** The order the grid is in, and the orders it can be in. */
    sort: string;
    sortOptions: DropdownOption[];
    onSortChange: (value: string) => void;
    onChange: (next: FilterState) => void;
    onClear: () => void;
}

/**
 * The catalogue toolbar: three lists and a switch, above the grid.
 *
 * Every control maps to a real query parameter on GET /product (category,
 * brand, minPrice, maxPrice, minRating), so the filtering happens in the
 * database rather than over a client-side copy of the catalogue. A pick
 * applies the moment it is made: no "apply" button, no page reload.
 *
 * The controls are lists rather than a row of chips because eleven categories
 * in a row pushed the products down and scrolled off the phone. Each one keeps
 * an "all" entry at the top, so clearing one filter does not mean clearing
 * every filter.
 *
 * The designs also show size and colour filters. The product model has no
 * variants, so there is nothing behind them; they are left out rather than
 * rendered as controls that would silently do nothing.
 *
 * The rating list follows the same rule, but from the data instead of a
 * decision: while no product has a rating it can only return an empty grid, so
 * it stays hidden, and it appears on its own the first time a review lands.
 */
export default function Filters({
    value,
    categories,
    brands,
    hasRatings = false,
    sort,
    sortOptions,
    onSortChange,
    onChange,
    onClear,
}: FiltersProps) {
    const { t, locale } = useLocale();
    const ar = locale === "ar";

    const label = (item: Category | Brand) =>
        locale === "en"
            ? ((item as Category).slug && categoryNameEn[item._id]) || brandNameEn[item._id] || item.name
            : item.name;

    const activeCount = Object.values(value).filter((entry) => entry !== undefined && entry !== false).length;

    /* One brand means one option that filters nothing: the list only earns its
       place once the shop stocks more than one. */
    const showBrands = brands.length > 1;

    const priceBand =
        PRICE_BANDS.find(
            (band) => band.min === value.minPrice && band.max === value.maxPrice && band.value !== ALL
        ) ?? PRICE_BANDS[0];

    const categoryOptions = [
        { value: ALL, label: t("allCategories") },
        ...categories.map((category) => ({ value: category._id, label: label(category) })),
    ];

    const priceOptions = PRICE_BANDS.map((band) => ({ value: band.value, label: ar ? band.ar : band.en }));

    const pickPrice = (next: string) => {
        const band = PRICE_BANDS.find((entry) => entry.value === next) ?? PRICE_BANDS[0];
        onChange({ ...value, minPrice: band.min, maxPrice: band.max });
    };

    /* One shape for the three controls, so the row reads as one toolbar. */
    const trigger = (heading: string) =>
        function Trigger({ open, selected }: { open: boolean; selected?: { label: string } }) {
            return (
                <span
                    className={`flex min-h-[3.25rem] w-full items-center justify-between gap-2 rounded-2xl px-4 py-2 transition ${
                        open ? "bg-surface-container ring-2 ring-primary" : "bg-surface-container-low hover:bg-surface-container"
                    }`}
                >
                    <span className="flex min-w-0 flex-col text-start">
                        <span className="text-[11px] leading-tight text-on-surface-variant">{heading}</span>
                        <span className="truncate text-label-lg text-on-surface">{selected?.label}</span>
                    </span>
                    <Icon
                        className={`shrink-0 text-[18px] text-on-surface-variant transition-transform ${open ? "rotate-180" : ""}`}
                        name="chevron"
                    />
                </span>
            );
        };

    return (
        <section
            aria-label={t("filters")}
            className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-space-md shadow-sm md:p-space-lg"
        >
            <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:gap-3">
                <Dropdown
                    className="col-span-2 md:w-56"
                    label={t("filterCategory")}
                    onChange={(next) => onChange({ ...value, category: next === ALL ? undefined : next })}
                    options={categoryOptions}
                    panelClassName="w-full min-w-[15rem]"
                    trigger={trigger(t("filterCategory"))}
                    value={value.category ?? ALL}
                />

                <Dropdown
                    className="md:w-56"
                    label={t("filterPrice")}
                    onChange={pickPrice}
                    options={priceOptions}
                    panelClassName="w-full min-w-[15rem]"
                    trigger={trigger(t("filterPrice"))}
                    value={priceBand.value}
                />

                <Dropdown
                    className="md:w-52"
                    label={t("sortLabel")}
                    onChange={onSortChange}
                    options={sortOptions}
                    panelClassName="w-full min-w-[14rem]"
                    trigger={trigger(t("sortLabel"))}
                    value={sort}
                />

                {showBrands && (
                    <Dropdown
                        className="md:w-48"
                        label={t("filterBrand")}
                        onChange={(next) => onChange({ ...value, brand: next === ALL ? undefined : next })}
                        options={[
                            { value: ALL, label: ar ? "كل الماركات" : "Any brand" },
                            ...brands.map((brand) => ({ value: brand._id, label: label(brand) })),
                        ]}
                        panelClassName="w-full min-w-[14rem]"
                        trigger={trigger(t("filterBrand"))}
                        value={value.brand ?? ALL}
                    />
                )}

                {hasRatings && (
                    <Dropdown
                        className="md:w-44"
                        label={t("filterRating")}
                        onChange={(next) =>
                            onChange({ ...value, minRating: next === ALL ? undefined : Number(next) })
                        }
                        options={[
                            { value: ALL, label: t("anyRating") },
                            ...RATINGS.map((rating) => ({
                                value: String(rating),
                                label: t("ratingAndUp", { n: rating }),
                            })),
                        ]}
                        panelClassName="w-full min-w-[12rem]"
                        trigger={trigger(t("filterRating"))}
                        value={value.minRating !== undefined ? String(value.minRating) : ALL}
                    />
                )}

                <label className="col-span-2 flex min-h-[3.25rem] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-4 text-label-md text-on-surface md:col-span-1 md:ms-auto">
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

                {activeCount > 0 && (
                    <button
                        className="col-span-2 btn-ghost text-label-sm md:col-span-1"
                        onClick={onClear}
                        type="button"
                    >
                        <Icon className="text-[16px]" name="close" />
                        {t("filterClear")}
                    </button>
                )}
            </div>
        </section>
    );
}
