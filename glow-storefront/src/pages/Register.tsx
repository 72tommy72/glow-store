import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLocale } from "../i18n";
import { pageImage } from "../design/images";
import { useAuth } from "../state/AuthContext";

/** Registration, from glow_web_38: the same split card as sign-in. */
export default function Register() {
    const { t } = useLocale();
    const { signUp } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = params.get("next") ?? "/account";

    const [userName, setUserName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        if (password.length < 8) return setError(t("authPasswordShort"));
        if (password !== confirm) return setError(t("authPasswordMismatch"));
        setBusy(true);
        try {
            const result = await signUp({ userName: userName.trim(), email: email.trim(), password });

            /*
             * Two honest destinations. When the shop asks for verification, the
             * next screen waits for a link. When it does not, the account is
             * already usable and the person is sent to sign in, not to a page
             * telling them to check a mailbox that will stay empty.
             */
            if (!result.verificationRequired) {
                navigate(`/login?created=1&next=${encodeURIComponent(next)}`, { replace: true });
                return;
            }

            navigate(`/confirm-email?email=${encodeURIComponent(email.trim())}&sent=${result.emailSent ? "1" : "0"}&next=${encodeURIComponent(next)}`, {
                replace: true,
            });
        } catch {
            setError(t("authErrorGeneric"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="container-glow py-space-xl">
            <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-surface-container-lowest shadow-lg md:grid-cols-2">
                <form className="flex min-w-0 flex-col gap-space-md p-space-lg" onSubmit={submit}>
                    <div>
                        <h1 className="text-headline-lg text-on-surface">{t("authRegisterTitle")}</h1>
                        <p className="mt-1 text-body-md text-on-surface-variant">{t("authRegisterBody")}</p>
                    </div>

                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                        {t("authName")}
                        <input
                            autoComplete="name"
                            className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                            minLength={3}
                            onChange={(event) => setUserName(event.target.value)}
                            required
                            value={userName}
                        />
                    </label>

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

                    <div className="grid gap-space-sm sm:grid-cols-2">
                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("authPassword")}
                            <input
                                autoComplete="new-password"
                                className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                dir="ltr"
                                minLength={8}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                type="password"
                                value={password}
                            />
                        </label>
                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("authConfirmPassword")}
                            <input
                                autoComplete="new-password"
                                className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                dir="ltr"
                                minLength={8}
                                onChange={(event) => setConfirm(event.target.value)}
                                required
                                type="password"
                                value={confirm}
                            />
                        </label>
                    </div>

                    {error && <p className="text-label-md text-error">{error}</p>}

                    <button className="btn-primary mt-1 h-12" disabled={busy} type="submit">
                        {t("authCreateAccount")}
                    </button>

                    <p className="text-label-md text-on-surface-variant">
                        {t("authHaveAccount")}{" "}
                        <Link className="text-primary underline" to={`/login?next=${encodeURIComponent(next)}`}>
                            {t("authGoLogin")}
                        </Link>
                    </p>
                </form>

                <div className="relative hidden md:block">
                    <img alt="" className="h-full w-full object-cover" src={pageImage("register", "panel")} />
                    <div className="absolute inset-0 bg-gradient-to-t from-on-surface/60 to-transparent" />
                    <p className="absolute inset-x-0 bottom-0 p-space-lg text-body-md text-on-primary">{t("brandPlace")}</p>
                </div>
            </div>
        </div>
    );
}
