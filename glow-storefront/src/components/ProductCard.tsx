import { Link } from "react-router-dom";
import Icon from "./Icon";
import Stars from "./Stars";
import { useLocale } from "../i18n";
import { discountPercent, formatPrice, priceOf } from "../lib/format";
import { imageUrl, type Product } from "../lib/api";
import { productNameEn } from "../lib/catalogue";

interface ProductCardProps {
    product: Product;
    /** The first row of a grid loads eagerly; everything else is deferred. */
    priority?: boolean;
}

export default function ProductCard({ product, priority = false }: ProductCardProps) {
    const { t, locale } = useLocale();
    const name = locale === "en" ? (productNameEn[product._id] ?? product.name) : product.name;
    const final = product.finalPrice ?? priceOf(product.price, product.discount);
    const percent = discountPercent(product.price, final);
    const out = product.availableItems <= 0;

    return (
        <article className="group flex flex-col gap-space-sm">
            <Link className="media-4-5 block" to={`/product/${product._id}`}>
                {imageUrl(product) ? (
                    <img
                        alt={name}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                        loading={priority ? "eager" : "lazy"}
                        src={imageUrl(product)}
                    />
                ) : (
                    <span className="grid h-full w-full place-items-center text-on-surface-variant">
                        <Icon name="grid" />
                    </span>
                )}

                {/* Badges sit at the logical start so they mirror with direction. */}
                <div className="absolute start-2 top-2 flex flex-col gap-1">
                    {percent > 0 ? (
                        <span className="chip bg-primary text-on-primary shadow-cta">
                            {t("discountLabel", { n: percent })}
                        </span>
                    ) : null}
                    {product.soldItems && product.soldItems > 80 ? (
                        <span className="chip bg-tertiary-fixed text-on-tertiary-fixed">
                            {t("bestBadge")}
                        </span>
                    ) : null}
                </div>

                {out && (
                    <span className="absolute inset-x-2 bottom-2 rounded-full bg-surface/90 py-1 text-center text-label-sm text-on-surface-variant backdrop-blur">
                        {t("outOfStock")}
                    </span>
                )}
            </Link>

            <div className="flex flex-col gap-1">
                <Link
                    className="line-clamp-2 min-h-[2.9em] text-body-md font-semibold text-on-surface transition hover:text-primary"
                    to={`/product/${product._id}`}
                >
                    {name}
                </Link>

                {product.averageRating ? (
                    <Stars count={product.totalReviews} value={product.averageRating} />
                ) : null}

                <div className="flex items-baseline gap-2">
                    <span className="text-label-lg text-primary">{formatPrice(final, locale)}</span>
                    {percent > 0 && (
                        <span className="text-label-sm text-outline line-through">
                            {formatPrice(product.price, locale)}
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
}
