import { getToken } from "./session";
import type { Order, PageMeta, Product } from "./api";

/**
 * The admin surface talks to endpoints the shopper never sees.
 *
 * It lives in its own module rather than in `api.ts` so the public client stays
 * exactly as small as the shop floor needs: nothing here is imported by a page a
 * visitor can reach.
 */
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export class AdminError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "AdminError";
        this.status = status;
    }
}

interface Envelope<T> {
    success?: boolean;
    message?: unknown;
    data?: T;
    meta?: PageMeta;
}

const call = async <T,>(
    path: string,
    options: { method?: string; body?: unknown; form?: FormData } = {}
): Promise<{ data: T; meta?: PageMeta }> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";

    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${BASE_URL}${path}`, {
        method: options.method ?? "GET",
        headers,
        body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    });

    const json = (await response.json().catch(() => ({}))) as Envelope<T>;

    if (!response.ok || json.success === false) {
        throw new AdminError(
            typeof json.message === "string" ? json.message : "تعذّر تنفيذ الطلب",
            response.status
        );
    }

    return { data: json.data as T, meta: json.meta };
};

const query = (params: Record<string, string | number | undefined>): string => {
    const entries = Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== "" && value !== "all"
    );
    if (!entries.length) return "";
    return `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString()}`;
};

export interface AdminProduct extends Product {
    isPublished?: boolean;
}

export interface AdminMessage {
    _id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: "new" | "read" | "replied";
    emailed: boolean;
    createdAt: string;
}

export interface AdminProductPatch {
    name?: string;
    price?: number;
    description?: string;
    availableItems?: number;
    isPublished?: boolean;
    defaultImageUrl?: string;
}

export const adminApi = {
    orders: (params: { page?: number; limit?: number; status?: string }) =>
        call<Order[]>(`/order/all${query(params)}`),

    setOrderStatus: (orderId: string, status: string) =>
        call<Order>(`/order/${orderId}/status`, { method: "PATCH", body: { status } }),

    /** Cancelling is its own endpoint: it puts the stock back. */
    cancelOrder: (orderId: string) =>
        call<Order>(`/order/${orderId}`, { method: "PATCH" }),

    products: (params: { page?: number; limit?: number; keyword?: string; isPublished?: string }) =>
        call<AdminProduct[]>(`/admin/products${query(params)}`),

    /*
     * Multipart, not JSON: the API's update route parses upload fields, and a
     * JSON body is rejected before it reaches the handler. No file is attached,
     * so this is the same write as before, just in the envelope the route reads.
     */
    updateProduct: (productId: string, patch: AdminProductPatch) => {
        const form = new FormData();
        Object.entries(patch).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") form.append(key, String(value));
        });
        return call<AdminProduct>(`/product/${productId}`, { method: "PATCH", form });
    },

    messages: (params: { page?: number; limit?: number; status?: string }) =>
        call<AdminMessage[]>(`/admin/messages${query(params)}`),

    setMessageStatus: (messageId: string, status: "new" | "read" | "replied") =>
        call<AdminMessage>(`/admin/messages/${messageId}`, { method: "PATCH", body: { status } }),
};
