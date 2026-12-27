import { useCallback, useEffect, useState } from "react";
import type { Order } from "../../lib/api";
import { adminApi, AdminError } from "../../lib/adminApi";
import { formatPrice } from "../../lib/format";
import { orderNumber } from "../../lib/orders";
import { countLabel, type CountForms } from "../../lib/count";
import { useLocale } from "../../i18n";

/**
 * Orders: the queue the shop owner actually works from.
 *
 * Filter, open, move the status, cancel. Every button calls the API and then
 * re-reads the row from the response, so the screen never shows a state the
 * server did not accept.
 */
const STATUSES = ["placed", "shipped", "delivered", "canceled", "refunded"] as const;

const COUNT: CountForms = {
    ar: { one: "طلب", two: "طلبان", few: "طلبات", many: "طلبًا" },
    en: { one: "order", other: "orders" },
};

const text = {
    ar: {
        status: "الحالة",
        all: "الكل",
        placed: "قيد التنفيذ",
        shipped: "تم الشحن",
        delivered: "تم التسليم",
        canceled: "ملغي",
        refunded: "مسترد",
        order: "الطلب",
        date: "التاريخ",
        total: "الإجمالي",
        open: "تفاصيل",
        close: "إغلاق",
        ship: "شحن",
        deliver: "تسليم",
        cancel: "إلغاء",
        address: "العنوان",
        phone: "الهاتف",
        items: "المنتجات",
        empty: "لا توجد طلبات بهذه الحالة.",
        loading: "جارٍ التحميل…",
        prev: "السابق",
        next: "التالي",
        page: "صفحة",
        of: "من",
        busy: "جارٍ التنفيذ…",
        cancelConfirm: "إلغاء الطلب وإرجاع المخزون؟",
    },
    en: {
        status: "Status",
        all: "All",
        placed: "Placed",
        shipped: "Shipped",
        delivered: "Delivered",
        canceled: "Canceled",
        refunded: "Refunded",
        order: "Order",
        date: "Date",
        total: "Total",
        open: "Details",
        close: "Close",
        ship: "Ship",
        deliver: "Deliver",
        cancel: "Cancel",
        address: "Address",
        phone: "Phone",
        items: "Items",
        empty: "No orders in this state.",
        loading: "Loading…",
        prev: "Previous",
        next: "Next",
        page: "Page",
        of: "of",
        busy: "Working…",
        cancelConfirm: "Cancel this order and return its stock?",
    },
} as const;

const totalOf = (order: Order): number => {
    if (typeof order.finalPrice === "number" && order.finalPrice > 0) return order.finalPrice;
    if (typeof order.totalCents === "number" && order.totalCents > 0) return order.totalCents / 100;
    return order.price;
};

export default function AdminOrders() {
    const { locale } = useLocale();
    const t = text[locale];

    const [rows, setRows] = useState<Order[]>([]);
    const [meta, setMeta] = useState<{ page?: number; totalPages?: number; total?: number }>({});
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<string>("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data, meta: pageMeta } = await adminApi.orders({ page, limit: 10, status });
            setRows(data ?? []);
            setMeta(pageMeta ?? {});
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setLoading(false);
        }
    }, [page, status]);

    useEffect(() => {
        void load();
    }, [load]);

    const move = async (order: Order, next: string) => {
        setBusyId(order._id);
        setError(null);
        try {
            const { data } = await adminApi.setOrderStatus(order._id, next);
            setRows((current) => current.map((row) => (row._id === order._id ? data : row)));
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setBusyId(null);
        }
    };

    const cancel = async (order: Order) => {
        if (!window.confirm(t.cancelConfirm)) return;
        setBusyId(order._id);
        setError(null);
        try {
            const { data } = await adminApi.cancelOrder(order._id);
            setRows((current) => current.map((row) => (row._id === order._id ? data : row)));
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setBusyId(null);
        }
    };

    const chipClass = (value: string) =>
        [
            "chip",
            value === "placed"
                ? "bg-surface-container-high text-on-surface"
                : value === "shipped"
                  ? "bg-secondary-container text-on-secondary-container"
                  : value === "delivered"
                    ? "bg-primary-fixed text-on-surface"
                    : "bg-surface-dim text-on-surface-variant",
        ].join(" ");

    return (
        <section>
            <div className="flex flex-wrap items-center gap-space-sm">
                <label className="text-label-md text-on-surface-variant" htmlFor="order-status">
                    {t.status}
                </label>
                <select
                    className="rounded-full bg-surface-container px-space-md py-space-sm text-label-md text-on-surface"
                    id="order-status"
                    onChange={(event) => {
                        setPage(1);
                        setStatus(event.target.value);
                    }}
                    value={status}
                >
                    <option value="all">{t.all}</option>
                    {STATUSES.map((value) => (
                        <option key={value} value={value}>
                            {t[value]}
                        </option>
                    ))}
                </select>
                {meta.total !== undefined && (
                    <span className="text-label-md text-on-surface-variant">
                        {countLabel(meta.total, COUNT, locale)}
                    </span>
                )}
            </div>

            {error && (
                <p className="mt-space-md rounded-xl bg-surface-container-high p-space-md text-body-md text-on-surface">
                    {error}
                </p>
            )}

            {loading ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.loading}</p>
            ) : rows.length === 0 ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.empty}</p>
            ) : (
                <ul className="mt-space-md space-y-space-sm">
                    {rows.map((order) => {
                        const open = openId === order._id;
                        return (
                        <li className="card-soft p-space-md" key={order._id}>
                            {/* One band carries the whole row: number, status and date at the
                                start, the total with its label next, the actions at the end, so
                                a collapsed row uses its width instead of pooling at one edge. */}
                            <div className="flex flex-col gap-space-sm md:grid md:grid-cols-[auto_1fr_auto] md:items-center md:gap-space-md">
                                <div className="flex flex-wrap items-center gap-space-sm">
                                    <span className="text-label-lg text-on-surface" dir="ltr">
                                        #{orderNumber(order)}
                                    </span>
                                    <span className={chipClass(order.status)}>{t[order.status as keyof typeof t] ?? order.status}</span>
                                    <span className="text-label-md text-on-surface-variant">
                                        {new Date(order.createdAt).toLocaleDateString(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}
                                    </span>
                                </div>
                                {/* The total is already on the row in the expanded body; the
                                    collapsed band carries it so the row is not half empty. */}
                                {!open && (
                                    <div className="flex items-baseline gap-space-sm md:justify-self-center">
                                        <span className="text-label-md text-on-surface-variant">{t.total}</span>
                                        <span className="text-label-lg text-on-surface">{formatPrice(totalOf(order), locale)}</span>
                                    </div>
                                )}
                                {/* The actions travel together so a narrow row wraps them
                                    as one group instead of leaving one button on its own line. */}
                                <div className="flex flex-wrap items-center gap-space-sm md:justify-self-end">
                                    {order.status === "placed" && (
                                        <button
                                            className="btn-secondary"
                                            disabled={busyId === order._id}
                                            onClick={() => void move(order, "shipped")}
                                            type="button"
                                        >
                                            {busyId === order._id ? t.busy : t.ship}
                                        </button>
                                    )}
                                    {order.status === "shipped" && (
                                        <button
                                            className="btn-secondary"
                                            disabled={busyId === order._id}
                                            onClick={() => void move(order, "delivered")}
                                            type="button"
                                        >
                                            {busyId === order._id ? t.busy : t.deliver}
                                        </button>
                                    )}
                                    {order.status !== "canceled" && order.status !== "refunded" && (
                                        <button
                                            className="btn-ghost"
                                            disabled={busyId === order._id}
                                            onClick={() => void cancel(order)}
                                            type="button"
                                        >
                                            {t.cancel}
                                        </button>
                                    )}
                                    <button
                                        className="btn-ghost"
                                        onClick={() => setOpenId(open ? null : order._id)}
                                        type="button"
                                    >
                                        {open ? t.close : t.open}
                                    </button>
                                </div>
                            </div>

                            {/* Body: products on one side, address on the other, both starting
                                at the same top edge. The total belongs to the products column. */}
                            <div
                                className={`mt-space-md gap-space-md border-t border-outline-variant pt-space-md md:grid-cols-2 md:gap-space-lg${open ? " grid" : " hidden"}`}
                            >
                                <div>
                                    <h3 className="text-label-lg text-on-surface">{t.items}</h3>
                                    <ul className="mt-space-xs space-y-space-xs">
                                        {(order.products ?? []).map((line, index) => (
                                            <li
                                                className="flex justify-between gap-space-sm text-body-md text-on-surface-variant"
                                                key={`${line.productId}-${index}`}
                                            >
                                                <span>
                                                    {line.name} × {line.quantity}
                                                </span>
                                                <span>{formatPrice(line.totalPrice ?? line.itemPrice, locale)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="mt-space-sm flex items-center justify-between gap-space-sm border-t border-outline-variant pt-space-sm">
                                        <span className="text-label-md text-on-surface-variant">{t.total}</span>
                                        <span className="text-label-lg text-on-surface">{formatPrice(totalOf(order), locale)}</span>
                                    </div>
                                </div>
                                <div className="space-y-space-xs">
                                    <h3 className="text-label-lg text-on-surface">{t.address}</h3>
                                    <p className="text-body-md text-on-surface-variant">{order.address}</p>
                                    <p className="text-body-md text-on-surface-variant">
                                        {/* The number stays LTR; <bdi> keeps the digits in order
                                            without pulling the line to the other side of the block. */}
                                        <bdi dir="ltr">{order.phone}</bdi>
                                    </p>
                                </div>
                            </div>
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
