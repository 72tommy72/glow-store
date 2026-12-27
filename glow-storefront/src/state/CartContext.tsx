import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, type CartLine } from "../lib/api";
import { getToken } from "../lib/session";
import { useAuth } from "./AuthContext";

interface CartValue {
    lines: CartLine[];
    subTotal: number;
    count: number;
    loading: boolean;
    /** True once the bag has been read at least once, so an empty bag is a fact
     *  rather than a page that has not finished loading. */
    loaded: boolean;
    /** False when there is no session: the caller sends the shopper to sign in. */
    add: (productId: string, quantity?: number) => Promise<boolean>;
    remove: (productId: string) => Promise<void>;
    refresh: () => Promise<void>;
    /** Local reset after an order empties the bag server-side. */
    clear: () => void;
}

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [lines, setLines] = useState<CartLine[]>([]);
    const [subTotal, setSubTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    /* Which session the bag was last read for: undefined means never read, and
       a value that no longer matches the signed-in user means the bag on screen
       belongs to someone else (or to nobody). */
    const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined);

    const apply = (view: { products: CartLine[]; subTotal: number }) => {
        setLines(view.products);
        setSubTotal(view.subTotal);
    };

    const refresh = useCallback(async () => {
        if (!user) {
            setLines([]);
            setSubTotal(0);
            setLoadedFor(null);
            return;
        }
        setLoading(true);
        try {
            apply(await api.cart());
        } catch {
            /* an empty bag is the safe reading of a failed read */
        } finally {
            setLoading(false);
            setLoadedFor(user._id);
        }
    }, [user]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    /**
     * The cart endpoints answer with the raw document, while the read endpoint
     * answers with populated products. Re-reading after a write is what keeps
     * the rendered lines identical to what a page load would show.
     */
    const add = useCallback(
        async (productId: string, quantity = 1) => {
            /*
             * The token, not the `user` captured at render: the sign-in page adds
             * the item straight after `signIn` resolves, in the same tick the
             * session was written, and the callback it holds was built when
             * there was still no user. That made the add silently return false
             * and the bag came back empty.
             */
            if (!getToken()) return false;
            await api.addToCart(productId, quantity);
            apply(await api.cart());
            return true;
        },
        [user]
    );

    const remove = useCallback(async (productId: string) => {
        await api.removeFromCart(productId);
        apply(await api.cart());
    }, []);

    const clear = useCallback(() => {
        setLines([]);
        setSubTotal(0);
    }, []);

    const count = lines.reduce((total, line) => total + line.quantity, 0);
    const loaded = loadedFor !== undefined && loadedFor === (user?._id ?? null);

    const value = useMemo(
        () => ({ lines, subTotal, count, loading, loaded, add, remove, refresh, clear }),
        [lines, subTotal, count, loading, loaded, add, remove, refresh, clear]
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
    const value = useContext(CartContext);
    if (!value) throw new Error("useCart must be used inside CartProvider");
    return value;
}
