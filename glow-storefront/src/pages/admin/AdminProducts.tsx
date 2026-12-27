import { useCallback, useEffect, useState } from "react";
import { adminApi, AdminError, type AdminProduct } from "../../lib/adminApi";
import { formatPrice } from "../../lib/format";
import { imageUrl } from "../../lib/api";
import { useLocale } from "../../i18n";
import { countLabel, type CountForms } from "../../lib/count";

/**
 * Catalogue: edit the shop's own products.
 *
 * Name, price, description, stock, publish state and a hosted image URL. The
 * write goes through the API's own update endpoint, which checks the permission
 * and that the signed-in account owns the product; this screen adds no shortcut
 * around either.
 */
const COUNT: CountForms = {
    ar: { one: "منتج", two: "منتجان", few: "منتجات", many: "منتجًا" },
    en: { one: "product", other: "products" },
};

const text = {
    ar: {
        search: "بحث بالاسم",
        filter: "الحالة",
        all: "الكل",
        published: "منشور",
        draft: "مسودة",
        name: "الاسم",
        price: "السعر",
        stock: "المخزون",
        description: "الوصف",
        imageUrl: "رابط الصورة",
        save: "حفظ",
        saving: "جارٍ الحفظ…",
        saved: "تم الحفظ",
        publish: "نشر",
        unpublish: "إخفاء",
        edit: "تعديل",
        close: "إغلاق",
        empty: "لا توجد منتجات.",
        loading: "جارٍ التحميل…",
        prev: "السابق",
        next: "التالي",
        page: "صفحة",
        of: "من",
        imageHint: "الصورة تُقرأ من رابط https مباشر، وتظهر هنا بعد الحفظ.",
        searchHint: "بحث باسم",
        stockNote:
            "كل الكميات 20 لأن صاحب المتجر لم يزوّدنا بجرد حقيقي بعد. الرقم الحقيقي يُكتب من هنا أو من الشيت عند وصوله.",
    },
    en: {
        search: "Search by name",
        filter: "State",
        all: "All",
        published: "Published",
        draft: "Draft",
        name: "Name",
        price: "Price",
        stock: "Stock",
        description: "Description",
        imageUrl: "Image URL",
        save: "Save",
        saving: "Saving…",
        saved: "Saved",
        publish: "Publish",
        unpublish: "Unpublish",
        edit: "Edit",
        close: "Close",
        empty: "No products.",
        loading: "Loading…",
        prev: "Previous",
        next: "Next",
        page: "Page",
        of: "of",
        imageHint: "The image is read from a direct https URL and appears here after saving.",
        searchHint: "Search by name",
        stockNote:
            "Every stock figure is 20 because the owner has not sent a real count yet. The real number is typed here, or imported, when it arrives.",
    },
} as const;

interface Draft {
    name: string;
    price: string;
    availableItems: string;
    description: string;
    defaultImageUrl: string;
}

const draftOf = (product: AdminProduct): Draft => ({
    name: product.name ?? "",
    price: String(product.price ?? ""),
    availableItems: String(product.availableItems ?? ""),
    description: product.description ?? "",
    defaultImageUrl: "",
});

export default function AdminProducts() {
    const { locale } = useLocale();
    const t = text[locale];

    const [rows, setRows] = useState<AdminProduct[]>([]);
    const [meta, setMeta] = useState<{ page?: number; totalPages?: number; total?: number }>({});
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");
    const [state, setState] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data, meta: pageMeta } = await adminApi.products({
                page,
                limit: 10,
                keyword,
                isPublished: state,
            });
            setRows(data ?? []);
            setMeta(pageMeta ?? {});
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setLoading(false);
        }
    }, [page, keyword, state]);

    useEffect(() => {
        void load();
    }, [load]);

    const patch = async (product: AdminProduct, body: Parameters<typeof adminApi.updateProduct>[1]) => {
        setBusy(true);
        setError(null);
        setNotice(null);
        try {
            const { data } = await adminApi.updateProduct(product._id, body);
            setRows((current) => current.map((row) => (row._id === product._id ? data : row)));
            setNotice(t.saved);
            return data;
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
            return null;
        } finally {
            setBusy(false);
        }
    };

    const save = async (product: AdminProduct) => {
        if (!draft) return;
        const body: Parameters<typeof adminApi.updateProduct>[1] = {
            name: draft.name.trim(),
            description: draft.description,
            price: Number(draft.price),
            availableItems: Number(draft.availableItems),
        };
        if (draft.defaultImageUrl.trim()) body.defaultImageUrl = draft.defaultImageUrl.trim();

        const saved = await patch(product, body);
        if (saved) setDraft(draftOf(saved));
    };

    return (
        <section>
            <div className="flex flex-wrap items-end gap-space-sm">
                <label className="w-full max-w-xs text-label-md text-on-surface-variant">
                    {t.search}
                    <input
                        className="mt-space-xs w-full rounded-full bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                        onChange={(event) => {
                            setPage(1);
                            setKeyword(event.target.value);
                        }}
                        placeholder={t.searchHint}
                        value={keyword}
                    />
                </label>
                <label className="text-label-md text-on-surface-variant">
                    {t.filter}
                    <select
                        className="mt-space-xs block rounded-full bg-surface-container px-space-md py-space-sm text-label-md text-on-surface"
                        onChange={(event) => {
                            setPage(1);
                            setState(event.target.value);
                        }}
                        value={state}
                    >
                        <option value="all">{t.all}</option>
                        <option value="true">{t.published}</option>
                        <option value="false">{t.draft}</option>
                    </select>
                </label>
                {meta.total !== undefined && (
                    <span className="text-label-md text-on-surface-variant">
                        {countLabel(meta.total, COUNT, locale)}
                    </span>
                )}
            </div>

            <p className="mt-space-sm rounded-xl bg-surface-container-low p-space-sm text-label-sm text-on-surface-variant">
                {t.stockNote}
            </p>

            {error && (
                <p className="mt-space-md rounded-xl bg-surface-container-high p-space-md text-body-md text-on-surface">
                    {error}
                </p>
            )}
            {notice && (
                <p className="mt-space-md text-label-md text-secondary">{notice}</p>
            )}

            {loading ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.loading}</p>
            ) : rows.length === 0 ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.empty}</p>
            ) : (
                <ul className="mt-space-md space-y-space-sm">
                    {rows.map((product) => {
                        const open = openId === product._id;
                        const published = product.isPublished !== false;
                        const src = imageUrl(product);
                        return (
                            <li className="card-soft p-space-md" key={product._id}>
                                <div className="flex flex-wrap items-center gap-space-md">
                                    <div className="media-4-5 w-16 shrink-0 overflow-hidden rounded-lg">
                                        {src ? (
                                            <img alt={product.name} className="h-full w-full object-cover" src={src} />
                                        ) : null}
                                    </div>
                                    <div className="min-w-36 flex-1">
                                        <p className="truncate text-label-lg text-on-surface">{product.name}</p>
                                        <p className="text-label-md text-on-surface-variant">
                                            {formatPrice(product.price, locale)} · {t.stock}: {product.availableItems}
                                        </p>
                                    </div>
                                    <span
                                        className={[
                                            "chip",
                                            published
                                                ? "bg-secondary-container text-on-secondary-container"
                                                : "bg-surface-dim text-on-surface-variant",
                                        ].join(" ")}
                                    >
                                        {published ? t.published : t.draft}
                                    </span>
                                    <div className="flex flex-wrap gap-space-sm">
                                        <button
                                            className="btn-ghost"
                                            onClick={() => {
                                                setOpenId(open ? null : product._id);
                                                setDraft(draftOf(product));
                                                setNotice(null);
                                            }}
                                            type="button"
                                        >
                                            {open ? t.close : t.edit}
                                        </button>
                                        <button
                                            className="btn-secondary"
                                            disabled={busy}
                                            onClick={() => void patch(product, { isPublished: !published })}
                                            type="button"
                                        >
                                            {published ? t.unpublish : t.publish}
                                        </button>
                                    </div>
                                </div>

                                {open && draft && (
                                    <div className="mt-space-md grid gap-space-md border-t border-outline-variant pt-space-md md:grid-cols-2">
                                        <label className="text-label-md text-on-surface-variant">
                                            {t.name}
                                            <input
                                                className="mt-space-xs w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                                onChange={(event) =>
                                                    setDraft({ ...draft, name: event.target.value })
                                                }
                                                value={draft.name}
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-space-sm">
                                            <label className="text-label-md text-on-surface-variant">
                                                {t.price}
                                                <input
                                                    className="mt-space-xs w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                                    inputMode="numeric"
                                                    onChange={(event) =>
                                                        setDraft({ ...draft, price: event.target.value })
                                                    }
                                                    value={draft.price}
                                                />
                                            </label>
                                            <label className="text-label-md text-on-surface-variant">
                                                {t.stock}
                                                <input
                                                    className="mt-space-xs w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                                    inputMode="numeric"
                                                    onChange={(event) =>
                                                        setDraft({ ...draft, availableItems: event.target.value })
                                                    }
                                                    value={draft.availableItems}
                                                />
                                            </label>
                                        </div>
                                        <label className="text-label-md text-on-surface-variant md:col-span-2">
                                            {t.description}
                                            <textarea
                                                className="mt-space-xs w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                                onChange={(event) =>
                                                    setDraft({ ...draft, description: event.target.value })
                                                }
                                                rows={3}
                                                value={draft.description}
                                            />
                                        </label>
                                        <label className="text-label-md text-on-surface-variant md:col-span-2">
                                            {t.imageUrl}
                                            <input
                                                className="mt-space-xs w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                                dir="ltr"
                                                onChange={(event) =>
                                                    setDraft({ ...draft, defaultImageUrl: event.target.value })
                                                }
                                                placeholder="https://…"
                                                value={draft.defaultImageUrl}
                                            />
                                            <span className="mt-space-xs block text-label-sm text-on-surface-variant">
                                                {t.imageHint}
                                            </span>
                                        </label>
                                        <div className="md:col-span-2">
                                            <button
                                                className="btn-primary"
                                                disabled={busy}
                                                onClick={() => void save(product)}
                                                type="button"
                                            >
                                                {busy ? t.saving : t.save}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="mt-space-lg flex items-center justify-center gap-space-md">
                <button
                    className="btn-ghost"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    type="button"
                >
                    {t.prev}
                </button>
                <span className="text-label-md text-on-surface-variant">
                    {t.page} {meta.page ?? page}
                    {meta.totalPages ? ` ${t.of} ${meta.totalPages}` : ""}
                </span>
                <button
                    className="btn-ghost"
                    disabled={!!meta.totalPages && page >= meta.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                    type="button"
                >
                    {t.next}
                </button>
            </div>
        </section>
    );
}
