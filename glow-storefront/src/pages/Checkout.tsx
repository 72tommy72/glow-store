import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLocale } from "../i18n";
import { api, ApiError, type Order, type ShippingOption } from "../lib/api";
import { formatPrice } from "../lib/format";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

/** The API's own rule, mirrored so the form can answer before the round trip. */
const PHONE = /^01[0125][0-9]{8}$/;
const COUNTRY = "EG";

/**
 * Checkout, from glow_17 for the address and delivery steps and glow_1 for the
 * payment step: one page rather than a wizard, because there are only three
 * things to decide and a shopper who has to page through them twice abandons.
 *
 * Card payment is not offered at all, not even as a disabled option: the API
 * refuses a card order when no payment provider is configured, and a method the
 * shop cannot take must not appear on the last screen before the sale. Cash on
 * delivery is the one method this page sells until a wallet or a gateway is
 * connected.
 */
export default function Checkout() {
    const { t, locale } = useLocale();
    const { user } = useAuth();
    const { lines, subTotal, loaded, loading, clear } = useCart();
    const navigate = useNavigate();

    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState(user?.phone ?? "");
    const [coupon, setCoupon] = useState("");
    const [options, setOptions] = useState<ShippingOption[]>([]);
    const [methodId, setMethodId] = useState("");
    const [past, setPast] = useState<Order[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (user?.phone) setPhone((current) => current || user.phone || "");
    }, [user]);

    useEffect(() => {
        let alive = true;
        api.shippingOptions(COUNTRY, subTotal)
            .then((list) => {
                if (!alive) return;
                setOptions(list);
                setMethodId((current) => current || list[0]?.methodId || "");
            })
            .catch(() => alive && setOptions([]));
        return () => {
            alive = false;
        };
    }, [subTotal]);

    /* Addresses from earlier orders: the only address history this backend keeps. */
    useEffect(() => {
        let alive = true;
        api.orders()
            .then((orders) => alive && setPast(orders))
            .catch(() => alive && setPast([]));
        return () => {
            alive = false;
        };
    }, []);

    const saved = useMemo(() => {
        const seen = new Map<string, { address: string; phone: string }>();
        past.forEach((order) => {
            if (!seen.has(order.address)) seen.set(order.address, { address: order.address, phone: order.phone });
        });
        return [...seen.values()].slice(0, 3);
    }, [past]);

    const chosen = options.find((option) => option.methodId === methodId);
    const shipping = chosen?.priceCents ?? 0;
    const total = subTotal + shipping;

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        if (address.trim().length < 10) return setError(t("checkoutAddressShort"));
        if (!PHONE.test(phone.trim())) return setError(t("checkoutPhoneInvalid"));
        setBusy(true);
        try {
            const placed = await api.placeOrder({
                address: address.trim(),
                phone: phone.trim(),
                payment: "cash",
                country: COUNTRY,
                shippingMethodId: methodId || undefined,
                coupon: coupon.trim() || undefined,
            });
            clear();
            navigate(`/order/${placed.orderId}?placed=1`, { replace: true });
        } catch (caught) {
            setError(caught instanceof ApiError && caught.message ? caught.message : t("authErrorGeneric"));
        } finally {
            setBusy(false);
        }
    };

    /*
     * Only an empty bag that has actually been read sends the shopper back.
     * Redirecting on the first render, while the bag was still loading, meant
     * checkout bounced to the bag on every visit and could never be reached.
     */
    useEffect(() => {
        if (loaded && !loading && lines.length === 0) navigate("/cart", { replace: true });
    }, [loaded, loading, lines.length, navigate]);

    /* The bag is read twice on a cold load: once with no session, then again as
       soon as the session resolves. Waiting for `loading` to settle is what stops
       the first, still-empty read from bouncing the shopper out of checkout. */
    if (!loaded || loading) {
        return <div className="container-glow py-space-xl text-center text-body-md text-on-surface-variant">…</div>;
    }

    if (lines.length === 0) return null;

    return (
        <form className="container-glow flex flex-col gap-space-lg py-space-lg" onSubmit={submit}>
            <h1 className="text-headline-lg text-on-surface">{t("checkoutTitle")}</h1>

            <div className="grid gap-space-lg md:grid-cols-[1fr_380px]">
                <div className="flex min-w-0 flex-col gap-space-md">
                    {/* ------------------------------------------------ address */}
                    <section className="card-soft flex flex-col gap-space-sm p-space-md">
                        <h2 className="text-headline-sm text-on-surface">{t("checkoutAddress")}</h2>

                        {saved.length > 0 && (
                            <div className="flex flex-col gap-2">
                                <span className="text-label-sm text-outline">{t("checkoutSaved")}</span>
                                <div className="flex flex-wrap gap-2">
                                    {saved.map((entry) => (
                                        <button
                                            className="chip border border-outline-variant bg-surface-container-lowest text-start text-on-surface-variant hover:border-primary hover:text-primary"
                                            key={entry.address}
                                            onClick={() => {
                                                setAddress(entry.address);
                                                setPhone(entry.phone);
                                            }}
                                            type="button"
                                        >
                                            {entry.address.length > 42 ? `${entry.address.slice(0, 42)}…` : entry.address}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("checkoutAddress")}
                            <textarea
                                className="min-h-24 rounded-xl border border-outline-variant bg-surface-container-low p-4 text-body-md outline-none focus:border-primary"
                                maxLength={300}
                                onChange={(event) => setAddress(event.target.value)}
                                placeholder={t("checkoutAddressHint")}
                                required
                                value={address}
                            />
                        </label>

                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("checkoutPhone")}
                            <input
                                className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                dir="ltr"
                                inputMode="numeric"
                                maxLength={11}
                                onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))}
                                placeholder="01xxxxxxxxx"
                                required
                                value={phone}
                            />
                            <span className="text-label-sm text-outline">{t("authPhoneHint")}</span>
                        </label>
                    </section>

                    {/* ----------------------------------------------- delivery */}
                    <section className="card-soft flex flex-col gap-space-sm p-space-md">
                        <h2 className="text-headline-sm text-on-surface">{t("checkoutDelivery")}</h2>
                        {options.length === 0 ? (
                            <p className="text-body-md text-on-surface-variant">{t("checkoutDeliveryEmpty")}</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {options.map((option) => (
                                    <label
                                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition ${
                                            methodId === option.methodId
                                                ? "border-primary bg-primary-fixed/40"
                                                : "border-outline-variant hover:border-outline"
                                        }`}
                                        key={option.methodId}
                                    >
                                        <span className="flex items-center gap-3">
                                            <input
                                                checked={methodId === option.methodId}
                                                className="accent-[color:var(--glow-primary,#a43c12)]"
                                                name="shipping"
                                                onChange={() => setMethodId(option.methodId)}
                                                type="radio"
                                                value={option.methodId}
                                            />
                                            <span className="flex flex-col">
                                                <span className="text-body-md font-semibold text-on-surface">{option.name}</span>
                                                {/* The method carries the shop's own
                                                    delivery promise ("24 hours on the
                                                    coast, 2 to 3 days elsewhere"); the
                                                    bare day range would contradict the
                                                    announcement bar. */}
                                                <span className="text-label-sm text-on-surface-variant">
                                                    {option.description ||
                                                        t("daysRange", {
                                                            min: option.minDeliveryDays,
                                                            max: option.maxDeliveryDays,
                                                        })}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="text-body-md font-semibold text-primary">
                                            {option.isFree || option.priceCents === 0 ? t("free") : formatPrice(option.priceCents, locale)}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* ------------------------------------------------ payment */}
                    <section className="card-soft flex flex-col gap-space-sm p-space-md">
                        <h2 className="text-headline-sm text-on-surface">{t("checkoutPayment")}</h2>
                        <label className="flex items-start gap-3 rounded-xl border border-primary bg-primary-fixed/40 p-3">
                            <input
                                checked
                                className="mt-1 accent-[color:var(--glow-primary,#a43c12)]"
                                name="payment"
                                readOnly
                                type="radio"
                            />
                            <span className="flex flex-col">
                                <span className="text-body-md font-semibold text-on-surface">{t("checkoutCash")}</span>
                                <span className="text-label-sm text-on-surface-variant">{t("checkoutCashNote")}</span>
                            </span>
                        </label>
                    </section>
                </div>

                {/* -------------------------------------------------- summary */}
                <aside className="card-raised flex h-fit flex-col gap-space-sm p-space-md md:sticky md:top-24">
                    <h2 className="text-headline-sm text-on-surface">{t("checkoutSummary")}</h2>

                    <ul className="flex flex-col gap-1">
                        {lines.map((line) => (
                            <li className="flex justify-between gap-2 text-body-sm text-on-surface-variant" key={line.productId._id}>
                                <span className="truncate">
                                    {line.productId.name} × {line.quantity}
                                </span>
                                <span className="shrink-0">
                                    {formatPrice((line.productId.finalPrice ?? line.productId.price) * line.quantity, locale)}
                                </span>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-1 flex items-center justify-between border-t border-outline-variant pt-2 text-body-md">
                        <span className="text-on-surface-variant">{t("cartSubtotal")}</span>
                        <span className="font-semibold text-on-surface">{formatPrice(subTotal, locale)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-md">
                        <span className="text-on-surface-variant">{t("checkoutDelivery")}</span>
                        <span className="font-semibold text-on-surface">
                            {shipping === 0 ? t("free") : formatPrice(shipping, locale)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-outline-variant pt-2 text-body-lg">
                        <span className="text-on-surface">{t("orderTotals")}</span>
                        <span className="font-extrabold text-primary">{formatPrice(total, locale)}</span>
                    </div>

                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("checkoutCoupon")}
                        <input
                            className="h-11 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                            dir="ltr"
                            maxLength={5}
                            onChange={(event) => setCoupon(event.target.value.toUpperCase())}
                            value={coupon}
                        />
                    </label>

                    {error && <p className="text-label-md text-error">{error}</p>}

                    <button className="btn-primary mt-1 h-12" disabled={busy} type="submit">
                        {busy ? t("checkoutPlacing") : t("checkoutPlace")}
                    </button>
                </aside>
            </div>
        </form>
    );
}
