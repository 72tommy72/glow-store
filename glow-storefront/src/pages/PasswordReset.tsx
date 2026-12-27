import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../i18n";
import { api, ApiError } from "../lib/api";

/**
 * Password reset, in the two steps the API actually has: ask for a code, then
 * set a new password with it.
 *
 * The first step can fail with 503, which means the shop has no mailbox and no
 * code can ever arrive. That is not an error to dress up: the page says so and
 * points at the shop, because a spinner followed by "check your email" would be
 * a promise nothing can keep.
 */
export default function PasswordReset() {
    const { t } = useLocale();

    const [step, setStep] = useState<"ask" | "code">("ask");
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const ask = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            await api.forgetPassword(email.trim());
            setStep("code");
        } catch (caught) {
            if (caught instanceof ApiError && caught.status === 503) setError(t("resetUnavailable"));
            else setError(t("resetFailed"));
        } finally {
            setBusy(false);
        }
    };

    const reset = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        if (password.length < 8) return setError(t("authPasswordShort"));
        if (password !== confirm) return setError(t("authPasswordMismatch"));
        setBusy(true);
        try {
            await api.resetPassword({
                email: email.trim(),
                forgetCode: code.trim(),
                password,
                confirmPassword: confirm,
            });
            setStep("code");
            setError("");
            setDone(true);
        } catch {
            setError(t("resetInvalidCode"));
        } finally {
            setBusy(false);
        }
    };

    const [done, setDone] = useState(false);

    return (
        <div className="container-glow flex justify-center py-space-xl">
            <div className="card-soft flex w-full max-w-md flex-col gap-space-md p-space-lg">
                <div>
                    <h1 className="text-headline-md text-on-surface">{t("resetTitle")}</h1>
                    <p className="mt-1 text-body-sm text-on-surface-variant">{t("resetLead")}</p>
                </div>

                {done ? (
                    <p className="text-body-md text-on-surface" role="status">
                        {t("resetDone")}{" "}
                        <Link className="text-primary underline" to="/login">
                            {t("authGoLogin")}
                        </Link>
                    </p>
                ) : step === "ask" ? (
                    <form className="flex flex-col gap-space-sm" onSubmit={ask}>
                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("resetEmail")}
                            <input
                                className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                dir="ltr"
                                onChange={(event) => setEmail(event.target.value)}
                                required
                                type="email"
                                value={email}
                            />
                        </label>
                        {error && <p className="text-label-md text-error">{error}</p>}
                        <button className="btn-primary h-12" disabled={busy} type="submit">
                            {t("resetSendCode")}
                        </button>
                    </form>
                ) : (
                    <form className="flex flex-col gap-space-sm" onSubmit={reset}>
                        <p className="text-body-sm text-on-surface-variant">
                            {t("resetCodeSent", { email: email.trim() })}
                        </p>
                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("resetCode")}
                            <input
                                className="h-12 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                dir="ltr"
                                inputMode="numeric"
                                maxLength={5}
                                onChange={(event) => setCode(event.target.value)}
                                required
                                value={code}
                            />
                        </label>
                        <label className="flex flex-col gap-1 text-label-md text-on-surface">
                            {t("resetNewPassword")}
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
                        {error && <p className="text-label-md text-error">{error}</p>}
                        <button className="btn-primary h-12" disabled={busy} type="submit">
                            {t("resetSubmit")}
                        </button>
                    </form>
                )}

                <Link className="text-label-md text-primary underline" to="/login">
                    {t("authGoLogin")}
                </Link>
            </div>
        </div>
    );
}
