import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api, type Order } from "../lib/api";
import { formatDate } from "../lib/orders";

/**
 * Addresses, from glow_web_32 and the add-address form in glow_29.
 *
 * There is no address book on this backend: the User model has a single phone
 * field and no address subdocument, and an order stores its delivery address as
 * one string. So this page shows the addresses that were actually used on
 * orders, newest first, which is the only address history that exists. Nothing
 * here is editable, because there is nothing to write to; checkout offers these
 * as one-tap fills instead.
 */
export default function Addresses() {
    const { t, locale } = useLocale();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        api.orders()
            .then((list) => alive && setOrders(list))
            .catch(() => alive && setOrders([]))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);

    const addresses = useMemo(() => {
        const seen = new Map<string, { address: string; phone: string; count: number; last: string }>();
        orders.forEach((order) => {
            const existing = seen.get(order.address);
            if (existing) {
                existing.count += 1;
            } else {
                seen.set(order.address, { address: order.address, phone: order.phone, count: 1, last: order.createdAt });
            }
        });
        return [...seen.values()];
    }, [orders]);

    if (!loading && addresses.length === 0) {
        return (
            <div className="card-soft flex flex-col items-center gap-space-sm p-space-xl text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-container text-outline">
                    <Icon className="text-[22px]" name="truck" />
                </span>
                <h2 className="text-headline-sm text-on-surface">{t("addressesEmpty")}</h2>
                <p className="text-body-md text-on-surface-variant">{t("addressesEmptyBody")}</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-space-sm">
            <p className="text-body-md text-on-surface-variant">{t("addressesBody")}</p>
            <div className="grid gap-space-sm sm:grid-cols-2">
                {addresses.map((entry) => (
                    <article className="card-soft flex flex-col gap-1 p-space-md" key={entry.address}>
                        <div className="flex items-center justify-between">
                            <span className="chip bg-primary-fixed text-on-primary-fixed">
                                {t("addressesOrders", { n: entry.count })}
                            </span>
                            <span className="text-label-sm text-outline">{formatDate(entry.last, locale)}</span>
                        </div>
                        <p className="text-body-md text-on-surface">{entry.address}</p>
                        <p className="text-label-md text-on-surface-variant" dir="ltr">{entry.phone}</p>
                    </article>
                ))}
            </div>
        </div>
    );
}
