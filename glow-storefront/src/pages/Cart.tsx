import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { formatNumber, formatPrice } from "../lib/format";
import { useShopFacts } from "../lib/useShopFacts";
import { productNameEn } from "../lib/catalogue";
import { imageUrl } from "../lib/api";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

/**
 * The bag, from glow_33: lines with a quantity stepper on one side, a summary
 * card with the subtotal and the checkout button on the other.
 *
 * Quantity is a set, not a step: POST /cart replaces the line's quantity, so
 * the stepper sends the absolute number and never a delta.
 */
export default function Cart() {
    const { t, locale } = useLocale();
    const { lines, subTotal, count, add, remove } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const facts = useShopFacts();
    /* The returns window is the same setting the returns page and the terms
       read, so the bag cannot promise a different number. */
    const returnDays = facts.data?.orders.returnWindowDays;

    /* The bag is stored against the account, so there is nothing to show, and
       nothing to say, until there is a shopper. */
    if (!user) {
        return (
            <div className="container-glow flex flex-col items-center gap-space-sm py-space-xl text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-surface-container text-outline">
                    <Icon className="text-[26px]" name="bag" />
                </span>
                <h1 className="text-headline-md text-on-surface">{t("cartSignInTitle")}</h1>
                <p className="text-body-md text-on-surface-variant">{t("cartSignInBody")}</p>
                <Link className="btn-primary mt-space-sm h-12 px-8" to="/login?next=%2Fcart">
                    {t("authSignIn")}
                </Link>
            </div>
        );
    }

    if (lines.length === 0) {
        return (
            <div className="container-glow flex flex-col items-center gap-space-sm py-space-xl text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-surface-container text-outline">
                    <Icon className="text-[26px]" name="bag" />
                </span>
                <h1 className="text-headline-md text-on-surface">{t("cartEmpty")}</h1>
                <p className="text-body-md text-on-surface-variant">{t("cartEmptyBody")}</p>
                <Link className="btn-primary mt-space-sm h-12 px-8" to="/products">
                    {t("cartBrowse")}
                </Link>
            </div>
        );
    }

    return (
        <div className="container-glow flex flex-col gap-space-lg py-space-lg">
            <div className="flex items-baseline justify-between">
                <h1 className="text-headline-lg text-on-surface">{t("cartTitle")}</h1>
                <span className="text-label-md text-on-surface-variant">{t("cartItemCount", { n: count })}</span>
            </div>

            <div className="grid gap-space-lg md:grid-cols-[1fr_360px]">
                <div className="flex min-w-0 flex-col gap-space-sm">
                <ul className="flex flex-col gap-space-sm">
                    {lines.map((line) => {
                        const product = line.productId;
                        const name = locale === "en" ? (productNameEn[product._id] ?? product.name) : product.name;
                        const unit = product.finalPrice ?? product.price;
                        return (
                            <li className="card-soft flex gap-space-sm p-space-sm" key={product._id}>
                                <Link className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-container" to={`/product/${product._id}`}>
                                    {imageUrl(product) && (
                                        <img alt={name} className="h-full w-full object-cover" src={imageUrl(product)} />
                                    )}
                                </Link>

                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                    <div className="flex items-start justify-between gap-2">
                                        <Link className="truncate text-body-md font-semibold text-on-surface hover:text-primary" to={`/product/${product._id}`}>
                                            {name}
                                        </Link>
                                        <button
                                            aria-label={t("cartRemove")}
                                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-outline hover:bg-surface-container hover:text-error"
                                            onClick={() => void remove(product._id)}
                                            type="button"
                                        >
                                            <Icon className="text-[16px]" name="close" />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest">
                                            <button
                                                aria-label={t("cartQuantity")}
                                                className="grid h-8 w-8 place-items-center rounded-full text-on-surface disabled:text-outline"
                                                disabled={line.quantity <= 1}
                                                onClick={() => void add(product._id, line.quantity - 1)}
                                                type="button"
                                            >
                                                <Icon className="text-[14px]" name="minus" />
                                            </button>
                                            <span className="w-6 text-center text-label-lg">{line.quantity}</span>
                                            <button
                                                aria-label={t("cartQuantity")}
                                                className="grid h-8 w-8 place-items-center rounded-full text-on-surface disabled:text-outline"
                                                disabled={line.quantity >= product.availableItems}
                                                onClick={() => void add(product._id, line.quantity + 1)}
                                                type="button"
                                            >
                                                <Icon className="text-[14px]" name="plus" />
                                            </button>
                                        </div>
                                        <span className="text-body-md font-semibold text-primary">
                                            {formatPrice(unit * line.quantity, locale)}
                                        </span>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                {/* A cart holding one line left the column short of the footer.
                    These are the shop's own terms, not filler. */}
                <div className="card-soft flex flex-col gap-2 p-space-md">
                    <h2 className="text-label-lg text-on-surface">{t("shippingTitle")}</h2>
                    {[
                        [t("shipCoastLabel"), t("shipCoastValue")],
                        [t("shipElsewhereLabel"), t("shipElsewhereValue")],
                        [
                            t("retWindowLabel"),
                            returnDays
                                ? t("retWindowValue", { days: formatNumber(returnDays, locale) })
                                : t("shippingUnavailable"),
                        ],
                    ].map(([label, value]) => (
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3" key={label}>
                            <span className="text-body-sm text-on-surface-variant">{label}</span>
                            <span className="text-body-sm font-semibold text-on-surface">{value}</span>
                        </div>
                    ))}
                </div>
                </div>

                <aside className="card-raised flex h-fit flex-col gap-space-sm p-space-md md:sticky md:top-24">
                    <h2 className="text-headline-sm text-on-surface">{t("checkoutSummary")}</h2>
                    <div className="flex items-center justify-between text-body-md text-on-surface-variant">
                        <span>{t("cartSubtotal")}</span>
                        <span className="font-semibold text-on-surface">{formatPrice(subTotal, locale)}</span>
                    </div>
                    <p className="text-label-sm text-outline">{t("cartDeliveryNote")}</p>
                    <button className="btn-primary mt-2 h-12" onClick={() => navigate("/checkout")} type="button">
                        {t("cartCheckout")}
                    </button>
                </aside>
            </div>
        </div>
    );
}
