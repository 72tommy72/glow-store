import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api, ApiError, type TrackedOrder } from "../lib/api";
import { formatPrice } from "../lib/format";
import { formatDate } from "../lib/orders";

/**
 * Public order tracking.
 *
 * The number and the phone together are the credential: the API returns the
 * status and the shape of the order, never the address or the phone back. There
 * is no courier behind this and no shipment number to show, so the page says
 * what the shop itself does: it moves the status, and the buyer sees it here.
 */
const STEPS = ["placed", "shipped", "delivered"] as const;

export default function Track() {
    const { t, locale } = useLocale();
    const [params] = useSearchParams();
    const [orderNumber, setOrderNumber] = useState((params.get("order") ?? "").toUpperCase());
    const [phone, setPhone] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [found, setFound] = useState<TrackedOrder | null>(null);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            setFound(await api.trackOrder({ orderNumber: orderNumber.trim(), phone: phone.trim() }));
        } catch (caught) {
            setFound(null);
            if (caught instanceof ApiError && caught.status === 429) setError(t("trackTooMany"));
            else if (caught instanceof ApiError && caught.status === 404) setError(t("trackNotFound"));
            else setError(t("trackNotFound"));
        } finally {
            setBusy(false);
        }
    };

    const label = (status: TrackedOrder["status"]) =>
        status === "placed"
            ? t("trackPlaced")
            : status === "shipped"
              ? t("trackShipped")
              : status === "delivered"
                ? t("trackDelivered")
                : status === "canceled"
                  ? t("trackCanceled")
                  : t("trackRefunded");

    const note = (status: TrackedOrder["status"]) =>
        status === "placed"
            ? t("trackPlacedNote")
            : status === "shipped"
              ? t("trackShippedNote")
              : status === "delivered"
                ? t("trackDeliveredNote")
                : status === "canceled"
                  ? t("trackCanceledNote")
                  : t("trackRefundedNote");

    const field =
        "h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary";

    return (
        <div className="container-glow flex max-w-2xl flex-col gap-space-lg py-space-xl">
            <div>
                <h1 className="text-headline-lg text-on-surface">{t("trackTitle")}</h1>
                <p className="mt-1 text-body-md text-on-surface-variant">{t("trackLead")}</p>
            </div>

            {!found && (
                <form className="card-soft flex flex-col gap-space-md p-space-md" onSubmit={submit}>
                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("trackOrderNumber")}
                        <input
                            className={field}
                            dir="ltr"
                            maxLength={8}
                            onChange={(event) => setOrderNumber(event.target.value.toUpperCase())}
                            placeholder="4FD26F98"
                            required
                            value={orderNumber}
                        />
                        <span className="text-label-sm text-outline">{t("trackOrderNumberHint")}</span>
                    </label>
                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("trackPhone")}
                        <input
                            className={field}
                            dir="ltr"
                            inputMode="numeric"
                            maxLength={11}
                            onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
                            placeholder="01xxxxxxxxx"
                            required
                            value={phone}
                        />
                    </label>
                    {error && <p className="text-label-md text-error">{error}</p>}
                    <button className="btn-primary h-12" disabled={busy} type="submit">
                        {busy ? t("trackBusy") : t("trackSubmit")}
                    </button>
                </form>
            )}

            {found && (
                <div className="flex flex-col gap-space-md">
                    <div className="card-soft flex flex-col gap-space-sm p-space-md">
                        <div className="flex items-start justify-between gap-space-sm">
                            <div>
                                <p className="text-label-sm text-outline">{t("trackStatusTitle")}</p>
                                <p className="text-headline-sm text-on-surface">{label(found.status)}</p>
                            </div>
                            <span className="grid h-10 w-10 place-items-center rounded-full bg-primary-fixed/60 text-primary">
                                <Icon name="check" />
                            </span>
                        </div>
                        <p className="text-body-md text-on-surface-variant">{note(found.status)}</p>

                        <ol className="mt-space-sm flex flex-col gap-2">
                            {STEPS.map((step) => {
                                const reached =
                                    found.status !== "canceled" &&
                                    found.status !== "refunded" &&
                                    STEPS.indexOf(step) <= STEPS.indexOf(found.status as (typeof STEPS)[number]);
                                return (
                                    <li className="flex items-center gap-2" key={step}>
                                        <span
                                            className={`grid h-6 w-6 place-items-center rounded-full text-label-sm ${
                                                reached
                                                    ? "bg-primary text-on-primary"
                                                    : "bg-surface-container text-outline"
                                            }`}
                                        >
                                            {reached ? <Icon className="text-[14px]" name="check" /> : ""}
                                        </span>
                                        <span
                                            className={
                                                reached
                                                    ? "text-body-md text-on-surface"
                                                    : "text-body-md text-on-surface-variant"
                                            }
                                        >
                                            {label(step)}
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>

                        <p className="mt-space-sm text-label-sm text-outline">{t("trackUpdatedByShop")}</p>
                    </div>

                    <div className="card-soft flex flex-col gap-2 p-space-md">
                        <div className="flex items-center justify-between gap-space-sm">
                            <span className="text-body-sm text-on-surface-variant">{t("trackOrderNumber")}</span>
                            <span className="text-body-md font-semibold text-on-surface" dir="ltr">
                                {found.orderNumber}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-space-sm">
                            <span className="text-body-sm text-on-surface-variant">
                                {t("ordersPlacedOn", { date: formatDate(found.placedAt, locale) })}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-space-sm">
                            <span className="text-body-sm text-on-surface-variant">{t("cartSubtotal")}</span>
                            <span className="text-body-md text-on-surface">{formatPrice(found.total, locale)}</span>
                        </div>
                    </div>

                    <button
                        className="btn-secondary h-12"
                        onClick={() => {
                            setFound(null);
                            setPhone("");
                            setError("");
                        }}
                        type="button"
                    >
                        {t("trackLookupAnother")}
                    </button>
                </div>
            )}
        </div>
    );
}
