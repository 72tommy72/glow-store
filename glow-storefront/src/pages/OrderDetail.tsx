import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api, imageUrl, type Order, type Product, type ReturnReason, type ReturnRecord } from "../lib/api";
import { claimedUnits, formatDate, isCancelable, orderNumber, orderTotal, returnDeadline, statusKey } from "../lib/orders";
import { formatPrice } from "../lib/format";
import { useShopFacts } from "../lib/useShopFacts";
import type { Dictionary } from "../i18n/dictionaries";

/** The reasons the API accepts, in the order the shop wants them offered. */
const REASONS: ReturnReason[] = ["damaged", "wrong_item", "not_as_described", "changed_mind", "arrived_late", "other"];

const REASON_KEY: Record<ReturnReason, keyof Dictionary> = {
    damaged: "returnReasonDamaged",
    wrong_item: "returnReasonWrongItem",
    not_as_described: "returnReasonNotAsDescribed",
    changed_mind: "returnReasonChangedMind",
    arrived_late: "returnReasonArrivedLate",
    other: "returnReasonOther",
};

interface DraftLine {
    checked: boolean;
    quantity: number;
    reason: ReturnReason;
}

/**
 * One order. The confirmation screen (glow_web_25) and the account's order view
 * (glow_46) are the same facts, so they are the same page: `?placed=1` adds the
 * success banner, nothing else changes.
 */
export default function OrderDetail() {
    const { t, locale } = useLocale();
    const { orderId = "" } = useParams();
    const [params] = useSearchParams();
    const placed = params.get("placed") === "1";

    const [order, setOrder] = useState<Order | null>(null);
    const [products, setProducts] = useState<Record<string, Product>>({});
    const [returns, setReturns] = useState<ReturnRecord[]>([]);
    const [draft, setDraft] = useState<Record<string, DraftLine>>({});
    const [comment, setComment] = useState("");
    const [returnBusy, setReturnBusy] = useState(false);
    const [returnNotice, setReturnNotice] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const facts = useShopFacts();

    useEffect(() => {
        let alive = true;
        Promise.all([api.order(orderId), api.products({ limit: 100 }), api.returns()])
            .then(([found, catalogue, requests]) => {
                if (!alive) return;
                setOrder(found);
                setProducts(Object.fromEntries(catalogue.items.map((product) => [product._id, product])));
                setReturns(requests);
            })
            .catch(() => alive && setError(t("authErrorGeneric")));
        return () => {
            alive = false;
        };
    }, [orderId, t]);

    /** Fetched with the session token, then handed to the browser as a file. */
    const downloadInvoice = async () => {
        if (!order) return;
        try {
            const blob = await api.invoice(order._id);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `glow-invoice-${orderNumber(order)}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch {
            setNotice(t("orderInvoiceUnavailable"));
        }
    };

    const cancel = async () => {
        if (!order) return;
        try {
            await api.cancelOrder(order._id);
            setOrder({ ...order, status: "canceled" });
            setNotice(t("orderCancelDone"));
        } catch {
            setNotice(t("orderCancelUnavailable"));
        }
    };

    /** Files the return, then re-reads the list so the page shows what the API now holds. */
    const fileReturn = async () => {
        if (!order) return;
        const items = Object.entries(draft)
            .filter(([, line]) => line.checked)
            .map(([productId, line]) => ({ productId, quantity: line.quantity, reason: line.reason }));
        if (items.length === 0) return;

        setReturnBusy(true);
        setReturnNotice("");
        try {
            await api.requestReturn({ orderId: order._id, items, comment: comment.trim() || undefined });
            setReturns(await api.returns());
            setDraft({});
            setComment("");
            setReturnNotice(t("returnDone"));
        } catch (caught) {
            setReturnNotice(caught instanceof Error ? caught.message : t("returnFailed"));
        } finally {
            setReturnBusy(false);
        }
    };

    if (error) return <p className="card-soft p-space-md text-body-md text-error">{error}</p>;
    if (!order) return <p className="card-soft p-space-md text-body-md text-on-surface-variant">…</p>;

    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-space-md">
            {placed && (
                <div className="card-soft flex items-center gap-3 border-s-4 border-secondary p-space-md">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary-container text-secondary">
                        <Icon className="text-[20px]" name="check" />
                    </span>
                    <div>
                        <h2 className="text-headline-sm text-on-surface">{t("orderPlacedTitle")}</h2>
                        <p className="text-body-md text-on-surface-variant">{t("orderPlacedBody")}</p>
                    </div>
                </div>
            )}

            <div className="card-soft flex flex-col gap-space-sm p-space-md">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    {/* Number and status belong together; spread across a
                        full-width row the chip floated alone in dead space. */}
                    <div className="flex items-center gap-3">
                        <div>
                            <p className="text-label-sm text-outline">{t("orderNumber")}</p>
                            <p className="font-latin text-body-lg font-bold tracking-wide text-on-surface" dir="ltr">
                                {orderNumber(order)}
                            </p>
                        </div>
                        <span className="chip bg-secondary-container text-on-secondary-container">{t(statusKey(order.status))}</span>
                    </div>
                    <span className="text-label-md text-on-surface-variant">{formatDate(order.createdAt, locale)}</span>
                </div>

                <ul className="flex flex-col divide-y divide-outline-variant">
                    {order.products.map((line) => {
                        const product = products[line.productId];
                        return (
                            <li className="flex items-center gap-3 py-2" key={`${order._id}-${line.productId}`}>
                                <span className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                                    {product && imageUrl(product) && (
                                        <img alt={line.name} className="h-full w-full object-cover" src={imageUrl(product)} />
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-body-md text-on-surface">{line.name}</span>
                                    <span className="block text-label-sm text-on-surface-variant">
                                        {line.quantity} × {formatPrice(line.itemPrice, locale)}
                                    </span>
                                </span>
                                <span className="text-body-md font-semibold text-on-surface">
                                    {formatPrice(line.totalPrice, locale)}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </div>

            <div className="grid gap-space-sm sm:grid-cols-2">
                <div className="card-soft flex flex-col gap-1 p-space-md">
                    <h3 className="text-label-lg text-on-surface">{t("orderDelivery")}</h3>
                    <p className="text-body-md text-on-surface-variant">{order.address}</p>
                    <p className="text-body-md text-on-surface-variant" dir="ltr">{order.phone}</p>
                    {order.shippingMethod?.name && (
                        <p className="text-label-md text-outline">{order.shippingMethod.name}</p>
                    )}
                </div>

                <div className="card-soft flex flex-col gap-1 p-space-md">
                    <h3 className="text-label-lg text-on-surface">{t("orderTotals")}</h3>
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                        <span>{t("cartSubtotal")}</span>
                        <span>{formatPrice(order.price, locale)}</span>
                    </div>
                    {order.discountCents > 0 && (
                        <div className="flex justify-between text-body-md text-secondary">
                            <span>{t("checkoutDiscount")}</span>
                            <span>−{formatPrice(order.discountCents, locale)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-body-md text-on-surface-variant">
                        <span>{t("checkoutDelivery")}</span>
                        <span>{order.shippingCents === 0 ? t("free") : formatPrice(order.shippingCents, locale)}</span>
                    </div>
                    {order.taxCents > 0 && (
                        <div className="flex justify-between text-body-md text-on-surface-variant">
                            <span>{t("checkoutTax", { rate: order.taxRate })}</span>
                            <span>{formatPrice(order.taxCents, locale)}</span>
                        </div>
                    )}
                    <div className="flex justify-between border-t border-outline-variant pt-2 text-body-lg">
                        <span className="text-on-surface">{t("orderTotals")}</span>
                        <span className="font-extrabold text-primary">{formatPrice(orderTotal(order), locale)}</span>
                    </div>
                    <p className="text-label-sm text-outline">
                        {t("orderPayment")}: {order.payment === "cash" ? t("paymentCash") : t("paymentVisa")}
                    </p>
                </div>
            </div>

            {(() => {
                const windowDays = facts.data?.orders.returnWindowDays;
                const claimed = claimedUnits(returns, order._id);
                const remainingOf = (productId: string, quantity: number) =>
                    Math.max(0, quantity - (claimed[productId] ?? 0));
                const deadline = windowDays ? returnDeadline(order, windowDays) : null;
                const withinWindow = deadline !== null && Date.now() <= deadline.getTime();
                const openLines = order.products.filter((line) => remainingOf(line.productId, line.quantity) > 0);
                const mine = returns.filter((request) => {
                    const id = typeof request.order === "string" ? request.order : String(request.order?._id ?? "");
                    return id === order._id;
                });

                return (
                    <div className="card-soft flex flex-col gap-space-sm p-space-md" id="return">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-label-lg text-on-surface">{t("returnSectionTitle")}</h3>
                            <Link className="text-label-md text-primary underline" to="/account/returns">
                                {t("returnViewAll")}
                            </Link>
                        </div>

                        {order.status !== "delivered" ? (
                            <p className="text-body-md text-on-surface-variant">{t("returnNotDelivered")}</p>
                        ) : windowDays === undefined ? null : !withinWindow ? (
                            <p className="text-body-md text-on-surface-variant">
                                {t("returnWindowClosed", { days: windowDays })}
                            </p>
                        ) : openLines.length === 0 ? (
                            <p className="text-body-md text-on-surface-variant">{t("returnAllClaimed")}</p>
                        ) : (
                            <>
                                <p className="text-label-md text-on-surface-variant">
                                    {t("returnWindowOpen", {
                                        date: deadline ? formatDate(deadline.toISOString(), locale) : "",
                                    })}
                                </p>

                                <ul className="flex flex-col divide-y divide-outline-variant">
                                    {openLines.map((line) => {
                                        const available = remainingOf(line.productId, line.quantity);
                                        const current: DraftLine = draft[line.productId] ?? {
                                            checked: false,
                                            quantity: 1,
                                            reason: "damaged",
                                        };
                                        const set = (patch: Partial<DraftLine>) =>
                                            setDraft((previous) => ({
                                                ...previous,
                                                [line.productId]: { ...current, ...patch },
                                            }));

                                        return (
                                            <li className="flex flex-col gap-2 py-2" key={`return-${line.productId}`}>
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        aria-label={line.name}
                                                        checked={current.checked}
                                                        className="h-5 w-5 shrink-0 accent-primary"
                                                        onChange={(event) => set({ checked: event.target.checked })}
                                                        type="checkbox"
                                                    />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-body-md text-on-surface">{line.name}</span>
                                                        <span className="block text-label-sm text-on-surface-variant">
                                                            {t("returnAvailable", { count: available })}
                                                        </span>
                                                    </span>
                                                </label>
                                                <div className="flex items-center gap-2 ps-7">
                                                <select
                                                    aria-label={t("returnQty")}
                                                    className="rounded-xl bg-surface-container px-2 py-1 text-label-md text-on-surface"
                                                    disabled={!current.checked}
                                                    onChange={(event) => set({ quantity: Number(event.target.value) })}
                                                    value={current.quantity}
                                                >
                                                    {Array.from({ length: available }, (_, index) => index + 1).map((count) => (
                                                        <option key={count} value={count}>
                                                            {count}
                                                        </option>
                                                    ))}
                                                </select>
                                                <select
                                                    aria-label={t("returnReasonLabel")}
                                                    className="rounded-xl bg-surface-container px-2 py-1 text-label-md text-on-surface"
                                                    disabled={!current.checked}
                                                    onChange={(event) => set({ reason: event.target.value as ReturnReason })}
                                                    value={current.reason}
                                                >
                                                    {REASONS.map((reason) => (
                                                        <option key={reason} value={reason}>
                                                            {t(REASON_KEY[reason])}
                                                        </option>
                                                    ))}
                                                </select>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <label className="text-label-md text-on-surface-variant">
                                    {t("returnCommentLabel")}
                                    <textarea
                                        className="mt-1 w-full rounded-xl bg-surface-container px-space-md py-space-sm text-body-md text-on-surface"
                                        maxLength={500}
                                        onChange={(event) => setComment(event.target.value)}
                                        rows={2}
                                        value={comment}
                                    />
                                </label>

                                <button
                                    className="btn-primary h-11 w-fit px-6"
                                    disabled={returnBusy || !Object.values(draft).some((line) => line.checked)}
                                    onClick={() => void fileReturn()}
                                    type="button"
                                >
                                    {returnBusy ? t("returnBusy") : t("returnSubmit")}
                                </button>
                            </>
                        )}

                        {returnNotice && <p className="text-label-md text-secondary">{returnNotice}</p>}

                        {mine.length > 0 && (
                            <div className="flex flex-col gap-1 border-t border-outline-variant pt-2">
                                <p className="text-label-md text-outline">{t("returnExistingTitle")}</p>
                                {mine.map((request) => (
                                    <p className="text-label-md text-on-surface-variant" key={request._id}>
                                        {formatDate(request.createdAt, locale)} · {t("returnQty")}:{" "}
                                        {request.items.reduce((total, item) => total + item.quantity, 0)} ·{" "}
                                        {t(`returnStatus${request.status.charAt(0).toUpperCase()}${request.status.slice(1)}` as keyof Dictionary)}
                                    </p>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })()}

            {notice && <p className="text-label-md text-secondary">{notice}</p>}

            <div className="flex flex-wrap gap-2">
                <Link className="btn-primary h-11 px-6" to="/products">
                    {t("orderContinue")}
                </Link>
                <Link
                    className="btn-secondary h-11 px-6"
                    to={`/track?order=${String(order._id).slice(-8).toUpperCase()}`}
                >
                    {t("trackFooterLink")}
                </Link>
                {order.invoice?.url && (
                    <button className="btn-secondary h-11 px-6" onClick={() => void downloadInvoice()} type="button">
                        {t("orderInvoice")}
                    </button>
                )}
                {isCancelable(order) && (
                    <button className="btn-secondary h-11 px-6" onClick={() => void cancel()} type="button">
                        {t("orderCancel")}
                    </button>
                )}
            </div>
        </div>
    );
}
