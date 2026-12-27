import { useState } from "react";
import Icon from "../components/Icon";
import { useLocale } from "../i18n";
import { api } from "../lib/api";
import { useShopFacts } from "../lib/useShopFacts";

/**
 * Contact, built on what the shop can actually do.
 *
 * The form posts to the API, which stores the message first and forwards it
 * only when a mailbox exists. The reply sentence follows the API's answer, so a
 * shop with no mail configured says the message is saved rather than claiming
 * it was e-mailed. The shop's published address is shown when one is set in the
 * store settings; when it is not, the page says so instead of inventing one.
 */
export default function Contact() {
    const { t } = useLocale();
    const facts = useShopFacts();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
    const [emailed, setEmailed] = useState(false);

    const supportEmail = facts.data?.store.supportEmail?.trim() ?? "";

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setState("busy");
        try {
            const result = await api.contact({
                name: name.trim(),
                email: email.trim(),
                subject: subject.trim(),
                message: message.trim(),
            });
            setEmailed(result.emailed);
            setState("done");
            setName("");
            setEmail("");
            setSubject("");
            setMessage("");
        } catch {
            setState("error");
        }
    };

    return (
        <div className="container-glow grid max-w-5xl grid-cols-1 gap-space-lg py-space-xl md:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex min-w-0 flex-col gap-space-md">
                <div>
                    <h1 className="text-headline-lg text-on-surface">{t("contactTitle")}</h1>
                    <p className="mt-1 text-body-md text-on-surface-variant">{t("contactLead")}</p>
                </div>

                {state === "done" ? (
                    <div className="card-soft flex items-start gap-space-sm p-space-md" role="status">
                        <Icon className="mt-0.5 text-[20px] text-secondary" name="check" />
                        <p className="text-body-md text-on-surface">
                            {emailed ? t("contactSent") : t("contactStored")}
                        </p>
                    </div>
                ) : (
                    <form className="flex w-full min-w-0 flex-col gap-space-sm" onSubmit={submit}>
                        <div className="grid gap-space-sm sm:grid-cols-2">
                            <label className="flex min-w-0 flex-col gap-1 text-label-md text-on-surface">
                                {t("contactName")}
                                <input
                                    className="h-12 w-full min-w-0 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                    minLength={2}
                                    onChange={(event) => setName(event.target.value)}
                                    required
                                    value={name}
                                />
                            </label>
                            <label className="flex min-w-0 flex-col gap-1 text-label-md text-on-surface">
                                {t("contactEmailField")}
                                <input
                                    className="h-12 w-full min-w-0 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                    dir="ltr"
                                    onChange={(event) => setEmail(event.target.value)}
                                    required
                                    type="email"
                                    value={email}
                                />
                            </label>
                        </div>

                        <label className="flex min-w-0 flex-col gap-1 text-label-md text-on-surface">
                            {t("contactSubject")}
                            <input
                                className="h-12 w-full min-w-0 rounded-xl border border-outline-variant bg-surface-container-low px-4 text-body-md outline-none focus:border-primary"
                                minLength={3}
                                onChange={(event) => setSubject(event.target.value)}
                                required
                                value={subject}
                            />
                        </label>

                        <label className="flex min-w-0 flex-col gap-1 text-label-md text-on-surface">
                            {t("contactMessage")}
                            <textarea
                                className="min-h-40 w-full rounded-xl border border-outline-variant bg-surface-container-low p-4 text-body-md outline-none focus:border-primary"
                                maxLength={2000}
                                minLength={10}
                                onChange={(event) => setMessage(event.target.value)}
                                required
                                value={message}
                            />
                        </label>

                        {state === "error" && <p className="text-label-md text-error">{t("contactFailed")}</p>}

                        <button className="btn-primary h-12 w-fit px-8" disabled={state === "busy"} type="submit">
                            {t("contactSend")}
                        </button>
                    </form>
                )}
            </div>

            <aside className="card-soft flex h-fit min-w-0 flex-col gap-space-sm p-space-md">
                <h2 className="text-label-lg text-on-surface">{t("contactShopEmail")}</h2>
                {supportEmail ? (
                    <a className="text-body-md text-primary underline" dir="ltr" href={`mailto:${supportEmail}`}>
                        {supportEmail}
                    </a>
                ) : (
                    <p className="text-body-sm text-on-surface-variant">{t("contactNoEmail")}</p>
                )}
            </aside>
        </div>
    );
}
