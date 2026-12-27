import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api, type ReturnReason, type ReturnRecord, type ReturnStatus } from "../lib/api";
import { formatDate } from "../lib/orders";
import { formatPrice } from "../lib/format";

/**
 * The customer's return requests and where each one stands.
 *
 * The states are the API's own lifecycle, not a shorter version of it: a
 * request that has been approved but not yet collected is a different thing
 * from one whose money has gone back, and the page says which.
 */
const STATUS_KEY: Record<ReturnStatus, string> = {
    requested: "returnStatusRequested",
    approved: "returnStatusApproved",
    received: "returnStatusReceived",
    inspected: "returnStatusInspected",
    refunded: "returnStatusRefunded",
    rejected: "returnStatusRejected",
};

const REASON_KEY: Record<ReturnReason, string> = {
    damaged: "returnReasonDamaged",
    wrong_item: "returnReasonWrongItem",
    not_as_described: "returnReasonNotAsDescribed",
    changed_mind: "returnReasonChangedMind",
    arrived_late: "returnReasonArrivedLate",
    other: "returnReasonOther",
};

const orderIdOf = (request: ReturnRecord): string =>
    typeof request.order === "string" ? request.order : String(request.order?._id ?? "");

const orderNumberOf = (request: ReturnRecord): string => orderIdOf(request).slice(-8).toUpperCase();

export default function AccountReturns() {
    const { t, locale } = useLocale();
    const [returns, setReturns] = useState<ReturnRecord[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let alive = true;
        api.returns()
            .then((list) => alive && setReturns(list))
            .catch(() => alive && setError(t("authErrorGeneric")));
        return () => {
            alive = false;
        };
    }, [t]);

    if (error) return <p className="card-soft p-space-md text-body-md text-error">{error}</p>;
    if (!returns) return <p className="card-soft p-space-md text-body-md text-on-surface-variant">…</p>;

    return (
        <div className="flex flex-col gap-space-md">
            <p className="text-body-md text-on-surface-variant">{t("returnsLead")}</p>

            {returns.length === 0 ? (
                <div className="card-soft flex flex-col items-start gap-space-sm p-space-md">
                    <p className="text-body-md text-on-surface">{t("returnsEmpty")}</p>
                    <Link className="text-label-md text-primary underline" to="/returns">
                        {t("returnsPolicyLink")}
                    </Link>
                </div>
            ) : (
                <ul className="flex flex-col gap-space-sm">
                    {returns.map((request) => (
                        <li className="card-soft flex flex-col gap-space-sm p-space-md" key={request._id}>
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                <div className="flex items-center gap-3">
                                    <div>
                                        <p className="text-label-sm text-outline">{t("orderNumber")}</p>
                                        <p className="font-latin text-body-lg font-bold tracking-wide text-on-surface" dir="ltr">
                                            {orderNumberOf(request)}
                                        </p>
                                    </div>
                                    <span className="chip bg-secondary-container text-on-secondary-container">
                                        {t(STATUS_KEY[request.status] as never)}
                                    </span>
                                </div>
                                <span className="text-label-md text-on-surface-variant">
                                    {t("returnsFiledOn", { date: formatDate(request.createdAt, locale) })}
                                </span>
                            </div>

                            <ul className="flex flex-col divide-y divide-outline-variant">
                                {request.items.map((item) => (
                                    <li className="flex items-center justify-between gap-3 py-2" key={`${request._id}-${item.productId}`}>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-body-md text-on-surface">{item.name}</span>
                                            <span className="block text-label-sm text-on-surface-variant">
                                                {t("returnQty")}: {item.quantity} · {t(REASON_KEY[item.reason] as never)}
                                            </span>
                                        </span>
                                        <span className="text-body-md text-on-surface-variant">
                                            {formatPrice(item.itemPrice, locale)}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            {typeof request.refundAmount === "number" && request.refundAmount > 0 && (
                                <p className="flex items-center gap-2 text-label-md text-secondary">
                                    <Icon className="text-[16px]" name="refresh" />
                                    {t("returnsRefund", { amount: formatPrice(request.refundAmount, locale) })}
                                </p>
                            )}

                            {request.decisionNote && (
                                <p className="text-label-md text-on-surface-variant">
                                    {t("returnsNote", { note: request.decisionNote })}
                                </p>
                            )}

                            <Link className="text-label-md text-primary underline" to={`/account/orders/${orderIdOf(request)}`}>
                                {t("returnsOrderLink")}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <Link className="text-label-md text-primary underline" to="/returns">
                {t("returnsPolicyLink")}
            </Link>
        </div>
    );
}
