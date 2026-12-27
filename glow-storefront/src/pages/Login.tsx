import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLocale } from "../i18n";
import { pageImage } from "../design/images";
import { ApiError } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { api } from "../lib/api";
import { useAuth } from "../state/AuthContext";
import { useCart } from "../state/CartContext";

/**
 * Sign-in, from glow_web_19: a split card, form on one side and a photograph on
 * the other. The copy is impersonal like the rest of the storefront; the design
 * addresses the shopper in the feminine ("مرحباً بعودتكِ") and that register was
 * settled against in phase 1.
 */
/* Seeded demo accounts (see the storefront seed script). Demo only. */
const DEMO_PASSWORD = "Demo12345";
const DEMO_ADMIN_EMAIL = "admin@demo.local";
const DEMO_CUSTOMER_EMAIL = "customer@demo.local";

export default function Login() {
    const { t } = useLocale();
    const { signIn } = useAuth();
    const { add } = useCart();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = params.get("next") ?? "/account";
    const addId = params.get("add");

    /* Whether this shop asks for e-mail verification, so the screen does not
       promise a message a deployment without a mailbox cannot send. */
    const config = useAsync((signal) => api.authConfig(signal), []);
    const created = params.get("created") === "1";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    /**
     * The shop is a portfolio demo, so the two seeded accounts sign in with one
     * click: a visitor who does not know the demo logins still sees the console
     * and the customer area. Nothing is hidden: the credentials are the seeded
     * demo ones and the note under the buttons says the data is sample data.
     */
    const quickSignIn = async (demoEmail: string, destination: string) => {
        setError("");
        setBusy(true);
        try {
            await signIn(demoEmail, DEMO_PASSWORD);
            navigate(destination, { replace: true });
        } catch {
            setError(t("authErrorGeneric"));
        } finally {
            setBusy(false);
        }
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            await signIn(email.trim(), password);
            if (addId) await add(addId, 1);
            navigate(next, { replace: true });
        } catch (caught) {
            const status = caught instanceof ApiError ? caught.status : 0;
            setError(status === 403 ? `${t("authErrorGeneric")} (${t("confirmCheckTitle")})` : t("authErrorGeneric"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="container-glow py-space-xl">
            <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-surface-container-lowest shadow-lg md:grid-cols-2">
                <form className="flex min-w-0 flex-col gap-space-md p-space-lg" onSubmit={submit}>
                    <div>
                        <h1 className="text-headline-lg text-on-surface">{t("authLoginTitle")}</h1>
                        <p className="mt-1 text-body-md text-on-surface-variant">{t("authLoginBody")}</p>
                    </div>

                    {created && (
                        <p className="rounded-xl bg-secondary-container px-4 py-3 text-label-md text-on-secondary-container" role="status">
                            {t("authCreatedSignIn")}
                        </p>
                    )}

                    {config.data?.verificationRequired === false && (
                        <p className="rounded-xl bg-surface-container-low px-4 py-3 text-label-sm text-on-surface-variant">
                            {t("authVerificationOff")}
                        </p>
                    )}

                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("authEmail")}
                        <input
                            autoComplete="email"
                            className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                            dir="ltr"
                            onChange={(event) => setEmail(event.target.value)}
                            required
                            type="email"
                            value={email}
                        />
                    </label>

                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("authPassword")}
                        <input
                            autoComplete="current-password"
                            className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                            dir="ltr"
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            type="password"
                            value={password}
                        />
                    </label>

                    {error && <p className="text-label-md text-error">{error}</p>}

                    <div className="flex items-center justify-between gap-2">
                        <Link className="text-label-sm text-primary underline" to="/password-reset">
                            {t("authForgot")}
                        </Link>
                    </div>

                    <button className="btn-primary mt-1 h-12" disabled={busy} type="submit">
                        {t("authSignIn")}
                    </button>

                    <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-space-sm">
                        <p className="text-label-sm font-semibold text-on-surface-variant">{t("authDemoHeading")}</p>
                        <div className="mt-space-xs flex flex-wrap gap-2">
                            <button
                                className="h-10 flex-1 whitespace-nowrap rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-label-md font-semibold text-primary transition-colors hover:border-primary"
                                disabled={busy}
                                onClick={() => void quickSignIn(DEMO_ADMIN_EMAIL, "/admin")}
                                type="button"
                            >
                                {t("authDemoAdmin")}
                            </button>
                            <button
                                className="h-10 flex-1 whitespace-nowrap rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-label-md font-semibold text-primary transition-colors hover:border-primary"
                                disabled={busy}
                                onClick={() => void quickSignIn(DEMO_CUSTOMER_EMAIL, "/account")}
                                type="button"
                            >
                                {t("authDemoCustomer")}
                            </button>
                        </div>
                        <p className="mt-space-xs text-label-sm text-on-surface-variant">{t("authDemoNote")}</p>
                    </div>

                    <p className="text-label-md text-on-surface-variant">
                        {t("authNoAccount")}{" "}
                        <Link className="text-primary underline" to={`/register?next=${encodeURIComponent(next)}`}>
                            {t("authGoRegister")}
                        </Link>
                    </p>
                </form>

                <div className="relative hidden md:block">
                    <img alt="" className="h-full w-full object-cover" src={pageImage("login", "panel")} />
                    <div className="absolute inset-0 bg-gradient-to-t from-on-surface/60 to-transparent" />
                    <p className="absolute inset-x-0 bottom-0 p-space-lg text-body-md text-on-primary">
                        {t("brandPlace")}
                    </p>
                </div>
            </div>
        </div>
    );
}
