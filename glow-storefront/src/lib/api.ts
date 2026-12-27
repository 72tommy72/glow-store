/**
 * Read-only client for the existing Glow API (the Express + Mongoose backend in
 * code/ecommerce-glow/backend). Phase 1 only needs four endpoints:
 *
 *   GET /product                 paginated catalogue, with filters and sort
 *   GET /product/single/:id      one product, with its latest reviews
 *   GET /category                the category list
 *   GET /search/suggest?q=       typeahead across products, categories, brands
 *
 * The API answers in several envelopes depending on the route (`message`,
 * `data`, `products`, `results`), which is pre-existing behaviour, so unwrap()
 * normalises it rather than every caller guessing.
 */

import { clearToken, getToken } from "./session";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface StoredImage {
    id?: string;
    url: string;
}

export interface Category {
    _id: string;
    name: string;
    slug?: string;
    image?: StoredImage;
}

export interface Brand {
    _id: string;
    name: string;
    slug?: string;
    image?: StoredImage;
}

export interface Review {
    _id: string;
    rating: number;
    comment?: string;
    isVerifiedPurchase?: boolean;
    createdAt: string;
}

export interface Product {
    _id: string;
    name: string;
    description?: string;
    images?: StoredImage[];
    defaultImage?: StoredImage;
    price: number;
    discount?: number;
    /** Server-side virtual: price after discount. */
    finalPrice?: number;
    availableItems: number;
    soldItems?: number;
    averageRating?: number;
    totalReviews?: number;
    category?: string | Category;
    brand?: string | Brand;
    reviews?: Review[];
    createdAt?: string;
}

export interface PageMeta {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    pages?: number;
}

export interface Paged<T> {
    items: T[];
    meta: PageMeta;
}

/** What the public tracking endpoint is allowed to return: status, no address. */
export interface TrackedOrder {
    orderNumber: string;
    status: "placed" | "shipped" | "delivered" | "canceled" | "refunded";
    placedAt: string;
    updatedAt: string;
    itemCount: number;
    total: number;
}

export type ReturnReason =
    | "damaged"
    | "wrong_item"
    | "not_as_described"
    | "changed_mind"
    | "arrived_late"
    | "other";

export type ReturnStatus =
    | "requested"
    | "approved"
    | "rejected"
    | "received"
    | "inspected"
    | "refunded";

export interface ReturnLine {
    productId: string;
    name: string;
    quantity: number;
    itemPrice: number;
    reason: ReturnReason;
    disposition?: "restock" | "damaged";
    refundedAmount?: number;
}

/** A return request as the API keeps it. `order` is populated on list reads. */
export interface ReturnRecord {
    _id: string;
    order: string | { _id?: string; status?: string; createdAt?: string; finalPrice?: number };
    items: ReturnLine[];
    status: ReturnStatus;
    comment?: string;
    decisionNote?: string;
    decidedAt?: string;
    receivedAt?: string;
    inspectedAt?: string;
    refundAmount?: number;
    refundedAt?: string;
    createdAt: string;
}

export interface Suggestions {
    products: Array<Pick<Product, "_id" | "name" | "price" | "defaultImage">>;
    categories: Array<Pick<Category, "_id" | "name">>;
    brands: Array<Pick<Brand, "_id" | "name">>;
}

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
        this.name = "ApiError";
    }
}

type Envelope<T> = {
    success?: boolean;
    /** Login only: the API has always put the JWT here as well as in `message`. */
    token?: string;
    message?: T | string;
    data?: T;
    result?: T;
    results?: T;
    products?: T;
    brands?: T;
    meta?: PageMeta;
};

const unwrap = <T,>(json: Envelope<T>): T =>
    (json?.data ?? json?.result ?? json?.results ?? json?.products ?? json?.brands ?? json?.message) as T;

interface SendOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
}

/**
 * One fetch wrapper for the whole API.
 *
 * The token is attached when there is one; a 401 clears it, because a token the
 * server rejects is worse than no token: it makes every later call fail in the
 * same way with no way back to a sign-in screen.
 */
const send = async <T,>(path: string, options: SendOptions = {}): Promise<Envelope<T>> => {
    const { method = "GET", body, signal } = options;
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        signal,
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    const json = (await response.json().catch(() => ({}))) as Envelope<T>;

    if (response.status === 401) clearToken();

    if (!response.ok || json.success === false) {
        throw new ApiError(
            typeof json.message === "string" ? json.message : "Request failed",
            response.status
        );
    }

    return json;
};

const request = <T,>(path: string, signal?: AbortSignal): Promise<Envelope<T>> =>
    send<T>(path, { signal });


/* ------------------------------------------------------------------ accounts */

export interface Me {
    _id: string;
    userName?: string;
    /** Set by the API; the admin surface gates on it, the API re-checks it. */
    role?: string;
    email: string;
    phone?: string;
    isConfirmed: boolean;
    createdAt?: string;
}

export interface RegisterResult {
    /** The API's own sentence, shown as-is so a failed send is not hidden. */
    message: string;
    /** False when the mailbox is unreachable; the account exists either way. */
    emailSent: boolean;
    /**
     * Whether this shop asks people to open a link before they can sign in.
     * False means the account works immediately, and the screens must say so
     * rather than promising an e-mail that will never arrive.
     */
    verificationRequired: boolean;
}

/* ---------------------------------------------------------------------- cart */

export interface CartLine {
    productId: Product;
    quantity: number;
}

export interface CartView {
    products: CartLine[];
    subTotal: number;
}

/* ------------------------------------------------------------------ wishlist */

export interface WishlistView {
    products: Array<Product | string>;
}

/* -------------------------------------------------------------------- orders */

export interface OrderLine {
    productId: string;
    name: string;
    quantity: number;
    itemPrice: number;
    totalPrice: number;
}

export interface Order {
    _id: string;
    /** The shop's own series number, allocated at creation. */
    orderNumber?: number;
    products: OrderLine[];
    address: string;
    phone: string;
    price: number;
    discountCents: number;
    shippingCents: number;
    shippingMethod?: { id?: string; name?: string };
    taxCents: number;
    taxRate: number;
    totalCents: number;
    finalPrice?: number;
    status: string;
    payment: string;
    isPaid: boolean;
    coupon?: { name?: string; discount?: number };
    /** Where the invoice PDF lives, and whether it was actually produced. */
    invoice?: { id?: string; url?: string };
    invoiceStatus?: "pending" | "ready" | "failed";
    invoiceError?: string;
    createdAt: string;
    /** Last write. The API closes returns a fixed number of days after this. */
    updatedAt?: string;
}

export interface PlaceOrderInput {
    address: string;
    phone: string;
    payment: "cash" | "visa";
    country?: string;
    shippingMethodId?: string;
    coupon?: string;
}

export interface PlacedOrder {
    orderId: string;
    total: number;
    shipping: number;
    tax: number;
}

/* ------------------------------------------------------------------ delivery */

export interface ShopFacts {
    store: { name: string; currency: string; supportEmail: string };
    orders: { returnWindowDays: number };
    shipping: { freeThresholdCents: number; methods: ShippingOption[] };
    tax: { enabled: boolean; pricesIncludeTax: boolean };
}

export interface ShippingOption {
    methodId: string;
    name: string;
    /** The shop's own delivery wording for this method, when it has one. */
    description?: string;
    priceCents: number;
    isFree: boolean;
    minDeliveryDays: number;
    maxDeliveryDays: number;
    /** Order subtotal above which this method is free; 0 means no threshold. */
    freeAboveCents?: number;
}

export type SortKey = "newest" | "price-asc" | "price-desc" | "rating";

const SORT_MAP: Record<SortKey, string> = {
    newest: "-createdAt",
    "price-asc": "price",
    "price-desc": "-price",
    rating: "-averageRating",
};

export interface ProductQuery {
    page?: number;
    limit?: number;
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    keyword?: string;
    sort?: SortKey;
}

const toQuery = (params: Record<string, string | number | undefined>): string => {
    const clean = Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
    );
    const search = new URLSearchParams(
        clean.map(([key, value]) => [key, String(value)])
    ).toString();
    return search ? `?${search}` : "";
};

export const api = {
    products: async (query: ProductQuery = {}, signal?: AbortSignal): Promise<Paged<Product>> => {
        const json = await request<Product[]>(
            `/product${toQuery({
                page: query.page,
                limit: query.limit ?? 12,
                category: query.category,
                brand: query.brand,
                minPrice: query.minPrice,
                maxPrice: query.maxPrice,
                minRating: query.minRating,
                keyword: query.keyword,
                sort: query.sort ? SORT_MAP[query.sort] : undefined,
            })}`,
            signal
        );
        return { items: unwrap<Product[]>(json) ?? [], meta: json.meta ?? {} };
    },

    product: async (id: string, signal?: AbortSignal): Promise<Product> =>
        unwrap<Product>(await request<Product>(`/product/single/${id}`, signal)),

    categories: async (signal?: AbortSignal): Promise<Category[]> =>
        unwrap<Category[]>(await request<Category[]>("/category", signal)) ?? [],

    brands: async (signal?: AbortSignal): Promise<Brand[]> =>
        unwrap<Brand[]>(await request<Brand[]>("/brand", signal)) ?? [],

    suggest: async (q: string, signal?: AbortSignal): Promise<Suggestions> =>
        unwrap<Suggestions>(
            await request<Suggestions>(`/search/suggest?q=${encodeURIComponent(q)}`, signal)
        ) ?? { products: [], categories: [], brands: [] },

    /* ------------------------------------------------------------- accounts */

    register: async (input: { userName: string; email: string; password: string }): Promise<RegisterResult> => {
        /*
         * The API validates `confirmPassword` on registration, and the form has
         * already compared the two fields before reaching here, so the second
         * copy is sent from the first. Without it every sign-up was answered
         * with 400 "confirmPassword is required".
         */
        const json = await send<unknown>("/auth/register", {
            method: "POST",
            body: { ...input, confirmPassword: input.password },
        });
        return {
            message: typeof json.message === "string" ? json.message : "",
            emailSent: Boolean((json as { emailSent?: boolean }).emailSent),
            verificationRequired: Boolean(
                (json as { verificationRequired?: boolean }).verificationRequired
            ),
        };
    },

    login: async (input: { email: string; password: string }): Promise<string> => {
        const json = await send<{ token?: string }>("/auth/login", { method: "POST", body: input });
        const token = json.token ?? (json as { data?: { token?: string } }).data?.token;
        if (!token) throw new ApiError("no token in the login response", 500);
        return token;
    },

    /** Activates an account from the code in the confirmation e-mail. */
    confirmEmail: async (code: string): Promise<void> => {
        await send(`/auth/confirmEmail/${encodeURIComponent(code)}`);
    },

    resendActivation: async (email: string): Promise<void> => {
        await send("/auth/resend-activation", { method: "POST", body: { email } });
    },

    me: async (signal?: AbortSignal): Promise<Me> =>
        unwrap<Me>(await send<Me>("/auth/me", { signal })),

    logout: async (): Promise<void> => {
        await send("/auth/logout", { method: "POST" });
    },

    /* ----------------------------------------------------------------- cart */

    cart: async (signal?: AbortSignal): Promise<CartView> => normaliseCart(unwrap<CartView>(await send<CartView>("/cart", { signal }))),

    addToCart: async (productId: string, quantity: number): Promise<CartView> =>
        normaliseCart(unwrap<CartView>(await send<CartView>("/cart", { method: "POST", body: { productId, quantity } }))),

    removeFromCart: async (productId: string): Promise<CartView> =>
        normaliseCart(unwrap<CartView>(await send<CartView>("/cart", { method: "DELETE", body: { productId } }))),

    /* ------------------------------------------------------------- wishlist */

    wishlist: async (signal?: AbortSignal): Promise<Product[]> =>
        normaliseWishlist(unwrap<WishlistView>(await send<WishlistView>("/wishlist", { signal }))),

    addToWishlist: async (productId: string): Promise<Product[]> =>
        normaliseWishlist(unwrap<WishlistView>(await send<WishlistView>("/wishlist", { method: "POST", body: { productId } }))),

    removeFromWishlist: async (productId: string): Promise<Product[]> =>
        normaliseWishlist(unwrap<WishlistView>(await send<WishlistView>("/wishlist", { method: "DELETE", body: { productId } }))),

    /* --------------------------------------------------------------- orders */

    placeOrder: async (input: PlaceOrderInput): Promise<PlacedOrder> =>
        unwrap<PlacedOrder>(await send<PlacedOrder>("/order", { method: "POST", body: input })),

    orders: async (signal?: AbortSignal): Promise<Order[]> =>
        unwrap<Order[]>(await send<Order[]>("/order", { signal })) ?? [],

    order: async (id: string, signal?: AbortSignal): Promise<Order> =>
        unwrap<Order>(await send<Order>(`/order/${id}`, { signal })),

    cancelOrder: async (id: string): Promise<void> => {
        await send(`/order/${id}`, { method: "PATCH" });
    },

    /** A customer's own return requests; staff see everything from the same route. */
    returns: async (signal?: AbortSignal): Promise<ReturnRecord[]> =>
        unwrap<ReturnRecord[]>(await send<ReturnRecord[]>("/returns?limit=50", { signal })) ?? [],

    requestReturn: async (input: {
        orderId: string;
        items: Array<{ productId: string; quantity: number; reason: ReturnReason }>;
        comment?: string;
    }): Promise<ReturnRecord> =>
        unwrap<ReturnRecord>(await send<ReturnRecord>("/returns", { method: "POST", body: input })),

    /**
     * Public tracking. No token: the short number plus the phone it was placed
     * with are the whole credential, and the response carries the status only.
     */
    trackOrder: async (input: { orderNumber: string; phone: string }): Promise<TrackedOrder> =>
        unwrap<TrackedOrder>(
            await send<TrackedOrder>("/order/track", { method: "POST", body: input })
        ),

    /**
     * The invoice PDF. It is fetched rather than linked because the API wants a
     * bearer token and a plain <a> cannot carry one.
     */
    invoice: async (id: string): Promise<Blob> => {
        const token = getToken();
        const response = await fetch(`${BASE_URL}/order/${id}/invoice`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!response.ok) throw new ApiError("invoice unavailable", response.status);

        return response.blob();
    },

    /**
     * What the sign-in and sign-up screens may say out loud: does this shop ask
     * for e-mail verification. Read from the API so the copy follows the
     * deployment's mail configuration instead of guessing at it.
     */
    authConfig: async (signal?: AbortSignal): Promise<{ verificationRequired: boolean }> => {
        const json = await send<{ verificationRequired?: boolean }>("/auth/config", { signal });
        const data = unwrap<{ verificationRequired?: boolean }>(json);
        return { verificationRequired: Boolean(data?.verificationRequired) };
    },

    /** Emails a reset code. Throws with status 503 when no mailbox is connected. */
    forgetPassword: async (email: string): Promise<void> => {
        await send("/auth/forgetPassword", { method: "PATCH", body: { email } });
    },

    resetPassword: async (input: {
        email: string;
        forgetCode: string;
        password: string;
        confirmPassword: string;
    }): Promise<void> => {
        await send("/auth/resetPassword", { method: "PATCH", body: input });
    },

    /**
     * The shop's own facts, read from the same records checkout prices from, so
     * the terms and delivery pages cannot state a number the till disagrees with.
     */
    shopFacts: async (signal?: AbortSignal): Promise<ShopFacts> =>
        unwrap<ShopFacts>(await send<ShopFacts>("/settings/public", { signal })),

    /** Keeps a newsletter address. Answers only after the API has stored it. */
    newsletter: async (email: string): Promise<{ alreadySubscribed: boolean }> => {
        const json = (await send<unknown>("/contact/newsletter", {
            method: "POST",
            body: { email },
        })) as unknown as { alreadySubscribed?: boolean };
        return { alreadySubscribed: Boolean(json.alreadySubscribed) };
    },

    /** Stores a message and forwards it when a mailbox exists. */
    contact: async (input: {
        name: string;
        email: string;
        subject: string;
        message: string;
    }): Promise<{ emailed: boolean; message: string }> => {
        const json = (await send<unknown>("/contact", {
            method: "POST",
            body: input,
        })) as unknown as { emailed?: boolean; message?: string };
        return {
            emailed: Boolean(json.emailed),
            message: typeof json.message === "string" ? json.message : "",
        };
    },

    /* ------------------------------------------------------------- delivery */

    shippingOptions: async (country: string, subtotalCents: number, signal?: AbortSignal): Promise<ShippingOption[]> =>
        unwrap<ShippingOption[]>(
            await send<ShippingOption[]>(
                `/shipping/quote?country=${encodeURIComponent(country)}&subtotalCents=${Math.round(subtotalCents)}`,
                { signal }
            )
        ) ?? [],
};

/** Ids and populated refs both turn up on products; this normalises them. */
export const refId = (ref: string | { _id: string } | undefined): string | undefined =>
    typeof ref === "string" ? ref : ref?._id;

export const imageUrl = (product: Pick<Product, "defaultImage" | "images">): string | undefined =>
    product.defaultImage?.url ?? product.images?.[0]?.url;

/**
 * The cart endpoint populates its products, but an empty cart comes back as
 * `{ products: [], subTotal: 0 }` with no user, and a line whose product was
 * deleted comes back as a bare id. Both are normalised here so no component
 * has to defend against them.
 */
function normaliseCart(view: CartView | undefined): CartView {
    const lines = (view?.products ?? []).filter(
        (line): line is CartLine => typeof line?.productId === "object" && line.productId !== null
    );
    return { products: lines, subTotal: view?.subTotal ?? 0 };
}

function normaliseWishlist(view: WishlistView | undefined): Product[] {
    return (view?.products ?? []).filter(
        (item): item is Product => typeof item === "object" && item !== null
    );
}
