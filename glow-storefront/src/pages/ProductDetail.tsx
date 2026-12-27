import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Accordion from "../components/Accordion";
import Gallery from "../components/Gallery";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import QuantityStepper from "../components/QuantityStepper";
import Stars from "../components/Stars";
import { useLocale } from "../i18n";
import { api, refId } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { brandNameEn, productDescriptionEn, productNameEn } from "../lib/catalogue";
import { discountPercent, formatPrice, priceOf } from "../lib/format";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

/**
 * Care copy is per category, not one sentence for the whole shop: "العناية
 * بالقطعة" is clothing language and reads wrong on a serum, a candle or a tote.
 */
const CARE_BY_CATEGORY: Record<string, string> = {
    "6b0000000000000000000001": "Bags",
    "6b0000000000000000000002": "Makeup",
    "6b0000000000000000000003": "Skincare",
    "6b0000000000000000000004": "Accessories",
    "6b0000000000000000000005": "Perfume",
    "6b0000000000000000000006": "Candles",
    "6b0000000000000000000007": "Tools",
    "6b0000000000000000000008": "Gifts",
    "6b0000000000000000000009": "Hair",
    "6b0000000000000000000010": "Body",
    "6b0000000000000000000011": "Nails",
};

const categoryKeyOf = (category: unknown): string => {
    const id = typeof category === "string" ? category : (category as { _id?: string } | undefined)?._id;
    return CARE_BY_CATEGORY[id ?? ""] ?? "General";
};

const careKey = (category: unknown) => `careTitle${categoryKeyOf(category)}` as never;
const careBodyKey = (category: unknown) => `careBody${categoryKeyOf(category)}` as never;

export default function ProductDetail() {
    const { productId = "" } = useParams();

    /* The bar is fixed to the bottom of the screen, so at the end of the scroll
       it sat on top of the footer's last line. Reserve exactly its height at the
       end of the document, on the widths where the bar exists, and nothing on
       desktop where it does not. Measured rather than assumed, so a change to
       the bar's padding cannot bring the overlap back. */
    const barRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const bar = barRef.current;
        if (!bar) return;
        const desktop = window.matchMedia("(min-width: 768px)");
        const apply = () => {
            document.body.style.paddingBottom = desktop.matches ? "" : `${bar.offsetHeight}px`;
        };
        apply();
        desktop.addEventListener("change", apply);
        window.addEventListener("resize", apply);
        return () => {
            desktop.removeEventListener("change", apply);
            window.removeEventListener("resize", apply);
            document.body.style.paddingBottom = "";
        };
        });
    const { t, locale } = useLocale();
    const { add } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    /** axis kind -> chosen option key, seeded from the product's own axes. */
    const [quantity, setQuantity] = useState(1);
    const [added, setAdded] = useState(false);
    const [wished, setWished] = useState(false);
    const [showSticky, setShowSticky] = useState(false);

    const product = useAsync((signal) => api.product(productId, signal), [productId]);

    const data = product.data;
    const categoryId = refId(data?.category);

    const related = useAsync(
        (signal) =>
            categoryId
                ? api.products({ category: categoryId, limit: 5, sort: "rating" }, signal)
                : Promise.resolve({ items: [], meta: {} }),
        [categoryId]
    );

    /**
     * The bag lives on the account, so a signed-out shopper is sent to sign in
     * with this product as the place to come back to, rather than being told the
     * bag is empty.
     */
    const addToBag = async () => {
        const ok = await add(productId, quantity);
        if (!ok) {
            // The sign-in page knows how to finish the add it was interrupted by.
            navigate(`/login?next=${encodeURIComponent(`/product/${productId}`)}&add=${productId}`);
            return;
        }
        setAdded(true);
        window.setTimeout(() => setAdded(false), 2500);
    };

    const toggleWishlist = async () => {
        if (!user) {
            navigate(`/login?next=${encodeURIComponent(`/product/${productId}`)}`);
            return;
        }
        if (wished) {
            await api.removeFromWishlist(productId);
            setWished(false);
            return;
        }
        await api.addToWishlist(productId);
        setWished(true);
    };

    useEffect(() => {
        if (!user) return;
        let alive = true;
        api.wishlist()
            .then((items) => alive && setWished(items.some((item) => item._id === productId)))
            .catch(() => undefined);
        return () => {
            alive = false;
        };
    }, [user, productId]);

    useEffect(() => {
        const onScroll = () => setShowSticky(window.scrollY > 620);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        setQuantity(1);
        setAdded(false);
    }, [productId]);

    const name = useMemo(() => {
        if (!data) return "";
        return locale === "en" ? (productNameEn[data._id] ?? data.name) : data.name;
    }, [data, locale]);

    const description = useMemo(() => {
        if (!data) return "";
        return locale === "en"
            ? (productDescriptionEn[data._id] ?? data.description ?? "")
            : (data.description ?? "");
    }, [data, locale]);

    if (product.error) {
        return (
            <div className="container-glow flex flex-col items-center gap-space-sm py-space-xl text-center">
                <Icon className="text-[32px] text-outline" name="bag" />
                <h1 className="text-headline-md text-on-surface">{t("notFoundTitle")}</h1>
                <p className="text-body-md text-on-surface-variant">{t("notFoundBody")}</p>
                <Link className="btn-secondary mt-space-sm" to="/products">
                    {t("backToShop")}
                </Link>
            </div>
        );
    }

    if (product.loading && !data) {
        return (
            <div className="container-glow grid gap-space-lg py-space-lg md:grid-cols-2">
                <div className="media-4-5 animate-pulse rounded-2xl bg-surface-container" />
                <div className="flex flex-col gap-space-sm">
                    <div className="h-6 w-1/3 animate-pulse rounded bg-surface-container" />
                    <div className="h-10 w-2/3 animate-pulse rounded bg-surface-container" />
                    <div className="h-6 w-1/4 animate-pulse rounded bg-surface-container" />
                </div>
            </div>
        );
    }



    if (!data) return null;

    const final = data.finalPrice ?? priceOf(data.price, data.discount);
    const percent = discountPercent(data.price, final);
    const out = data.availableItems <= 0;
    const brandName =
        locale === "en" ? (brandNameEn[refId(data.brand) ?? ""] ?? "") : "";
    const reviews = data.reviews ?? [];




    return (
        <div className="container-glow flex flex-col gap-space-xl py-space-lg">
            {/* ---------------------------------------------------------- Breadcrumb */}
            <nav aria-label={t("navMenu")} className="flex flex-wrap items-center gap-1 text-label-sm text-on-surface-variant">
                <Link className="hover:text-primary" to="/">
                    {t("crumbHome")}
                </Link>
                <Icon className="text-[12px] text-outline" name="chevron" />
                <Link className="hover:text-primary" to="/products">
                    {t("crumbProducts")}
                </Link>
                <Icon className="text-[12px] text-outline" name="chevron" />
                <span className="truncate text-on-surface">{name}</span>
            </nav>

            <div className="grid gap-space-lg md:grid-cols-2 md:gap-space-xl">
                <Gallery images={data.images ?? []} name={name} />

                {/* ------------------------------------------------------- Buy column */}
                <div className="flex flex-col gap-space-md">
                    <div className="flex flex-col gap-1">
                        {brandName && (
                            <span className="text-label-sm text-secondary">{brandName}</span>
                        )}
                        <h1 className="text-[26px] font-bold leading-snug text-on-surface md:text-[30px]">
                            {name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-space-sm">
                            {/* No reviews means no stars and no 0.0: an empty
                                row of stars reads as a zero-star rating, and
                                the sentence below already says there are none. */}
                            {data.totalReviews ? (
                                <Stars
                                    count={data.totalReviews}
                                    value={data.averageRating ?? 0}
                                />
                            ) : null}
                            {data.totalReviews ? (
                                <a className="text-label-sm text-primary underline" href="#reviews">
                                    {t("reviewsTitle")}
                                </a>
                            ) : null}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[26px] font-extrabold text-primary">
                            {formatPrice(final, locale)}
                        </span>
                        {percent > 0 && (
                            <>
                                <span className="text-body-md text-outline line-through">
                                    {formatPrice(data.price, locale)}
                                </span>
                                <span className="chip bg-primary-fixed text-on-primary-fixed">
                                    {t("discountLabel", { n: percent })}
                                </span>
                            </>
                        )}
                    </div>

                    {/* The description lives in the الوصف accordion below, open by
                        default. Printing it here as well put the same sentence on
                        the page twice. */}

                    <div className="flex items-center gap-2 text-label-md">
                        {out ? (
                            <span className="chip bg-error-container text-on-error-container">
                                {t("outOfStock")}
                            </span>
                        ) : data.availableItems <= 5 ? (
                            <span className="chip bg-tertiary-fixed text-on-tertiary-fixed">
                                {t("lowStock", { n: data.availableItems })}
                            </span>
                        ) : (
                            <span className="chip bg-secondary-container text-on-secondary-container">
                                {t("inStockLabel")}
                            </span>
                        )}
                    </div>

                    {/* Quantity + CTA */}
                    <div className="flex flex-wrap items-center gap-space-sm">
                        <QuantityStepper
                            label={t("quantityLabel")}
                            max={Math.max(1, data.availableItems)}
                            onChange={setQuantity}
                            value={quantity}
                        />
                        <button
                            className="btn-primary min-w-40 flex-1"
                            disabled={out}
                            onClick={() => void addToBag()}
                            type="button"
                        >
                            <Icon className="text-[18px]" name="bag" />
                            {added ? t("added") : t("addToCart")}
                        </button>
                        <button
                            aria-label={t("wishlistAdd")}
                            aria-pressed={wished}
                            className={`grid h-12 w-12 place-items-center rounded-full border transition ${
                                wished
                                    ? "border-primary bg-primary-fixed/50 text-primary"
                                    : "border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
                            }`}
                            onClick={() => void toggleWishlist()}
                            type="button"
                        >
                            <Icon className="text-[20px]" name="heart" />
                        </button>
                    </div>

                    <div className="mt-space-sm">
                        <Accordion defaultOpen title={t("descriptionTitle")}>
                            {description}
                        </Accordion>
                        <Accordion title={t("shippingTitle")}>{t("shippingBody")}</Accordion>
                        <Accordion title={t(careKey(data.category))}>{t(careBodyKey(data.category))}</Accordion>
                    </div>
                </div>
            </div>

            {/* ------------------------------------------------------------- Reviews */}
            <section className="flex flex-col gap-space-md" id="reviews">
                <h2 className="text-headline-md text-on-surface">{t("reviewsTitle")}</h2>
                {reviews.length === 0 ? (
                    <p className="text-body-md text-on-surface-variant">{t("reviewsEmpty")}</p>
                ) : (
                    <div className="grid gap-space-md md:grid-cols-[240px_1fr]">
                        <div className="card-soft flex flex-col items-center gap-1 p-space-md text-center">
                            <span className="text-[40px] font-extrabold leading-none text-on-surface">
                                {data.totalReviews ? (data.averageRating ?? 0).toFixed(1) : ""}
                            </span>
                            {data.totalReviews ? <Stars value={data.averageRating ?? 0} /> : null}
                            <span className="text-label-sm text-on-surface-variant">
                                {t("reviewsCount", { n: data.totalReviews ?? reviews.length })}
                            </span>
                        </div>
                        <ul className="flex flex-col gap-space-sm">
                            {reviews.map((review) => (
                                <li className="card-soft flex flex-col gap-1 p-space-md" key={review._id}>
                                    <div className="flex items-center justify-between gap-2">
                                        <Stars value={review.rating} />
                                        {review.isVerifiedPurchase && (
                                            <span className="chip bg-secondary-container text-on-secondary-container">
                                                <Icon className="text-[12px]" name="check" />
                                                {t("verifiedPurchase")}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-body-md text-on-surface-variant">{review.comment}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            {/* ------------------------------------------------------------- Related */}
            {(related.data?.items.length ?? 0) > 1 && (
                <section className="flex flex-col gap-space-md">
                    <h2 className="text-headline-md text-on-surface">{t("relatedTitle")}</h2>
                    <div className="grid grid-cols-2 gap-space-md md:grid-cols-4">
                        {(related.data?.items ?? [])
                            .filter((item) => item._id !== data._id)
                            .slice(0, 4)
                            .map((item) => (
                                <ProductCard key={item._id} product={item} />
                            ))}
                    </div>
                </section>
            )}

            {/* ---------------------------------------------------- Sticky mobile bar */}
            <div
                ref={barRef}
                className={`fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface/95 p-space-sm backdrop-blur transition-transform md:hidden ${
                    showSticky ? "translate-y-0" : "translate-y-full"
                }`}
            >
                <div className="flex items-center gap-space-sm">
                    <div className="flex min-w-0 flex-col">
                        <span className="truncate text-label-sm text-on-surface-variant">{name}</span>
                        <span className="text-label-lg text-primary">{formatPrice(final, locale)}</span>
                    </div>
                    <button
                        className="btn-primary ms-auto flex-1"
                        disabled={out}
                        onClick={() => void addToBag()}
                        type="button"
                    >
                        {added ? t("added") : t("stickyAdd", { price: formatPrice(final, locale) })}
                    </button>
                </div>
            </div>
        </div>
    );
}
