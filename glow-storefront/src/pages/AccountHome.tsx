import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../i18n";
import { api, type Order, type ReturnRecord } from "../lib/api";
import { formatDate, orderTotal } from "../lib/orders";
import { formatPrice } from "../lib/format";
import { useAuth } from "../state/AuthContext";

export default function AccountHome() {
    const { t, locale } = useLocale();
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [returns, setReturns] = useState<ReturnRecord[]>([]);

    useEffect(() => {
        let alive = true;
        api.orders()
            .then((list) => alive && setOrders(list))
            .catch(() => alive && setOrders([]));
        api.returns()
            .then((list) => alive && setReturns(list))
            .catch(() => alive && setReturns([]));
        return () => {
            alive = false;
        };
    }, []);

    const spent = orders.reduce((sum, order) => sum + orderTotal(order), 0);

    return (
        <div className="flex flex-col gap-space-md">
            <div className="card-soft flex flex-wrap items-center justify-between gap-space-sm p-space-md">
                <div>
                    <p className="text-label-sm text-outline">{t("authSignedInAs")}</p>
                    <p className="text-headline-sm text-on-surface">{user?.userName ?? user?.email}</p>
                    <p className="mt-1 text-label-md text-on-surface-variant" dir="ltr">{user?.email}</p>
                </div>
                <div className="text-end">
                    <p className="text-label-sm text-outline">{t("accountSince")}</p>
                    <p className="text-body-md text-on-surface">{user?.createdAt ? formatDate(user.createdAt, locale) : "—"}</p>
                </div>
            </div>

            <div className="grid gap-space-sm sm:grid-cols-2">
                <Link className="card-soft flex items-center justify-between p-space-md hover:shadow-md" to="/account/orders">
                    <span className="text-body-md text-on-surface">{t("accountOrders")}</span>
                    <span className="text-headline-sm font-extrabold text-primary">{orders.length}</span>
                </Link>
                <div className="card-soft flex items-center justify-between p-space-md">
                    <span className="text-body-md text-on-surface">{t("orderTotals")}</span>
                    <span className="text-headline-sm font-extrabold text-primary">{formatPrice(spent, locale)}</span>
                </div>
                <Link className="card-soft flex items-center justify-between p-space-md hover:shadow-md" to="/account/returns">
                    <span className="text-body-md text-on-surface">{t("returnsTitle")}</span>
                    <span className="text-headline-sm font-extrabold text-primary">{returns.length}</span>
                </Link>
            </div>
        </div>
    );
}
