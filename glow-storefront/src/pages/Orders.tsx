import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api, imageUrl, type Order, type Product } from "../lib/api";
import { formatDate, orderNumber, orderTotal, statusKey } from "../lib/orders";
import { formatPrice } from "../lib/format";

/** The order list from glow_web_16: cards with status, thumbnails and total. */
export default function Orders() {
    const { t, locale } = useLocale();
    const [orders, setOrders] = useState<Order[]>([]);
    const [products, setProducts] = useState<Record<string, Product>>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        Promise.all([api.orders(), api.products({ limit: 100 })])
            .then(([list, catalogue]) => {
                if (!alive) return;
                setOrders(list);
                setProducts(Object.fromEntries(catalogue.items.map((product) => [product._id, product])));
            })
            .catch(() => alive && setOrders([]))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);

    if (!loading && orders.length === 0) {
        return (
            <div className="card-soft flex flex-col items-center gap-space-sm p-space-xl text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-container text-outline">
                    <Icon className="text-[22px]" name="bag" />
                </span>
                <h2 className="text-headline-sm text-on-surface">{t("ordersEmpty")}</h2>
                <p className="text-body-md text-on-surface-variant">{t("ordersEmptyBody")}</p>
                <Link className="btn-primary mt-space-sm h-11 px-6" to="/products">
                    {t("cartBrowse")}
                </Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-space-sm">
            {orders.map((order) => (
                <article
                    className="card-soft flex flex-col gap-space-sm p-space-md lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-space-md"
                    key={order._id}
                >
                    {/* One card, three zones: number, status and date at the start, the total
                        with its label in the middle, the action at the end. Below the
                        breakpoint they stack in reading order with the action last. */}
                    <div className="flex flex-wrap items-center gap-space-sm lg:col-start-1 lg:row-start-1">
                        <div>
                            <p className="text-label-sm text-outline">{t("orderNumber")}</p>
                            <p className="font-latin text-body-md font-bold tracking-wide text-on-surface" dir="ltr">
                                {orderNumber(order)}
                            </p>
                        </div>
                        <span className="chip bg-secondary-container text-on-secondary-container">{t(statusKey(order.status))}</span>
                        <span className="text-label-md text-on-surface-variant">
                            {t("ordersPlacedOn", { date: formatDate(order.createdAt, locale) })}
                        </span>
                    </div>

                    <div className="flex items-baseline gap-space-sm lg:col-start-2 lg:row-start-1 lg:justify-self-center">
                        <span className="text-label-md text-on-surface-variant">{t("orderTotals")}</span>
                        <span className="text-body-md font-semibold text-primary">{formatPrice(orderTotal(order), locale)}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:row-start-2">
                        {order.products.slice(0, 4).map((line) => {
                            const product = products[line.productId];
                            return (
                                <span
                                    className="h-14 w-12 overflow-hidden rounded-lg bg-surface-container"
                                    key={`${order._id}-${line.productId}`}
                                    title={line.name}
                                >
                                    {product && imageUrl(product) && (
                                        <img alt={line.name} className="h-full w-full object-cover" src={imageUrl(product)} />
                                    )}
                                </span>
                            );
                        })}
                        <span className="text-label-md text-on-surface-variant">{t("cartItemCount", { n: order.products.length })}</span>
                    </div>

                    <Link
                        className="btn-secondary h-10 self-start px-4 lg:col-start-3 lg:row-start-1 lg:justify-self-end lg:self-auto"
                        to={`/account/orders/${order._id}`}
                    >
                        {t("orderView")}
                    </Link>
                </article>
            ))}
        </div>
    );
}
