import type { Order } from "./api";
import type { Dictionary } from "../i18n/dictionaries";

/** The API's status strings, mapped to dictionary keys. */
const STATUS_KEYS: Record<string, keyof Dictionary> = {
    placed: "statusPlaced",
    shipped: "statusShipped",
    delivered: "statusDelivered",
    canceled: "statusCanceled",
    refunded: "statusRefunded",
};

export const statusKey = (status: string): keyof Dictionary => STATUS_KEYS[status] ?? "statusPlaced";

/** Orders store the charged total; `finalPrice` is the older virtual. */
export const orderTotal = (order: Order): number =>
    order.totalCents || order.finalPrice || order.price;

/**
 * The number the shop allocated at creation, six digits wide so every number in
 * a list is the same width. The id tail stays only as a fallback for an order
 * placed before the series existed.
 */
export const orderNumber = (order: Order): string =>
    typeof order.orderNumber === "number"
        ? String(order.orderNumber).padStart(6, "0")
        : order._id.slice(-8).toUpperCase();

export const formatDate = (iso: string, locale: "ar" | "en"): string => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        /* The shop's timezone, not the device's: an order placed at 00:15 in
           Cairo must not read as the previous day on a server in UTC. */
        timeZone: "Africa/Cairo",
    }).format(date);
};

/** Cancelling is only offered while the order is still with the store. */
export const isCancelable = (order: Order): boolean =>
    order.status === "placed" || order.status === "shipped" ? order.status === "placed" : false;

/**
 * When returns close for an order.
 *
 * The API measures the window from the order's last write, not from a delivery
 * timestamp it does not store, so the form measures it the same way: a page
 * that counted from somewhere else would offer a request the API then refuses.
 */
export const returnDeadline = (order: Order, windowDays: number): Date | null => {
    const base = order.updatedAt ?? order.createdAt;
    const time = new Date(base).getTime();
    if (Number.isNaN(time)) return null;
    return new Date(time + windowDays * 24 * 60 * 60 * 1000);
};

/** Units already claimed by return requests that were not rejected. */
export const claimedUnits = (
    returns: Array<{ order: unknown; status: string; items: Array<{ productId: string; quantity: number }> }>,
    orderId: string
): Record<string, number> => {
    const claimed: Record<string, number> = {};
    returns
        .filter((request) => {
            const id =
                typeof request.order === "string"
                    ? request.order
                    : String((request.order as { _id?: string } | null)?._id ?? "");
            return id === orderId && request.status !== "rejected";
        })
        .forEach((request) =>
            request.items.forEach((item) => {
                const key = String(item.productId);
                claimed[key] = (claimed[key] ?? 0) + item.quantity;
            })
        );
    return claimed;
};
