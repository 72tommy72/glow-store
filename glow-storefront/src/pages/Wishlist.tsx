import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import { useLocale } from "../i18n";
import { api, type Product } from "../lib/api";
import { useCart } from "../state/CartContext";

/** The wishlist, from glow_web_3: the same product grid, with removal. */
export default function Wishlist() {
    const { t } = useLocale();
    const { add } = useCart();
    const [items, setItems] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        api.wishlist()
            .then((list) => alive && setItems(list))
            .catch(() => alive && setItems([]))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);

    const remove = async (productId: string) => {
        const next = await api.removeFromWishlist(productId);
        setItems(next);
    };

    if (!loading && items.length === 0) {
        return (
            <div className="card-soft flex flex-col items-center gap-space-sm p-space-xl text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-container text-outline">
                    <Icon className="text-[22px]" name="heart" />
                </span>
                <h2 className="text-headline-sm text-on-surface">{t("wishlistEmpty")}</h2>
                <p className="text-body-md text-on-surface-variant">{t("wishlistEmptyBody")}</p>
                <Link className="btn-primary mt-space-sm h-11 px-6" to="/products">
                    {t("cartBrowse")}
                </Link>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-space-sm md:grid-cols-3">
            {items.map((product) => (
                <div className="flex h-full flex-col gap-1" key={product._id}>
                    {/* The card grows so the buttons line up across a row even when
                        one product name wraps to two lines. */}
                    <div className="flex-1">
                        <ProductCard product={product} />
                    </div>
                    <div className="flex gap-1">
                        <button className="btn-primary h-9 flex-1 text-label-md" onClick={() => void add(product._id, 1)} type="button">
                            {t("wishlistAddToBag")}
                        </button>
                        <button
                            aria-label={t("wishlistRemove")}
                            className="grid h-9 w-9 place-items-center rounded-full border border-outline-variant text-outline hover:text-error"
                            onClick={() => void remove(product._id)}
                            type="button"
                        >
                            <Icon className="text-[14px]" name="close" />
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}
