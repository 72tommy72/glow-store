import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api } from "../lib/api";
import { useAsync } from "../lib/useAsync";

/**
 * Two states on one page, because the API sends people here both ways: the
 * e-mail link arrives as /confirm-email/:code (this page activates the account),
 * and a deployment that sets CONFIRM_EMAIL_REDIRECT_URL drops the browser on
 * /confirm-email with no code, where the account is already active.
 */
export default function ConfirmEmail() {
    const { t } = useLocale();
    const { code } = useParams();
    const [params] = useSearchParams();
    const email = params.get("email") ?? "";
    const sent = params.get("sent") !== "0";

    const config = useAsync((signal) => api.authConfig(signal), []);
    const [state, setState] = useState<"idle" | "working" | "ok" | "failed">(code ? "working" : "idle");
    const [resent, setResent] = useState("");

    useEffect(() => {
        if (!code) return;
        let alive = true;
        api.confirmEmail(code)
            .then(() => alive && setState("ok"))
            .catch(() => alive && setState("failed"));
        return () => {
            alive = false;
        };
    }, [code]);

    const resend = async () => {
        if (!email) return;
        try {
            await api.resendActivation(email);
            setResent(t("confirmResent"));
        } catch {
            setResent(t("confirmSendFailed"));
        }
    };

    return (
        <div className="container-glow flex justify-center py-space-xl">
            <div className="card-soft flex w-full max-w-xl flex-col items-center gap-space-md p-space-xl text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-primary-fixed text-primary">
                    <Icon className="text-[26px]" name={state === "failed" ? "close" : "mail"} />
                </span>

                {code ? (
                    <>
                        <h1 className="text-headline-md text-on-surface">{t("confirmTitle")}</h1>
                        <p className="text-body-md text-on-surface-variant">
                            {state === "ok" ? t("confirmOk") : state === "failed" ? t("confirmFailed") : "…"}
                        </p>
                        {state === "ok" && (
                            <Link className="btn-primary h-12 px-8" to="/login">
                                {t("authGoLogin")}
                            </Link>
                        )}
                    </>
                ) : config.data?.verificationRequired === false ? (
                    /* No mailbox on this shop: nothing was sent, so nothing is
                       asked for. The account already works. */
                    <>
                        <h1 className="text-headline-md text-on-surface">{t("confirmCheckTitle")}</h1>
                        <p className="text-body-md text-on-surface-variant">{t("authVerificationOff")}</p>
                        <Link className="btn-primary h-12 px-8" to="/login">
                            {t("authGoLogin")}
                        </Link>
                    </>
                ) : (
                    <>
                        <h1 className="text-headline-md text-on-surface">{t("confirmCheckTitle")}</h1>
                        <p className="text-body-md text-on-surface-variant">{t("confirmCheckBody", { email })}</p>
                        {!sent && (
                            <p className="rounded-xl bg-error-container px-4 py-3 text-label-md text-on-error-container">
                                {t("confirmSendFailed")}
                            </p>
                        )}
                        {email && (
                            <button className="btn-secondary h-11 px-6" onClick={resend} type="button">
                                {t("confirmResend")}
                            </button>
                        )}
                        {resent && <p className="text-label-md text-secondary">{resent}</p>}
                        <Link className="text-label-md text-primary underline" to="/login">
                            {t("authGoLogin")}
                        </Link>
                    </>
                )}
            </div>
        </div>
    );
}
