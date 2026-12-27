import { useCallback, useEffect, useState } from "react";
import { adminApi, AdminError, type AdminMessage } from "../../lib/adminApi";
import { useLocale } from "../../i18n";
import { countLabel, type CountForms } from "../../lib/count";

/**
 * Contact messages.
 *
 * The form writes to the database before it ever tries the mailbox, so these
 * rows exist even on a shop with no mail provider. That is the point of this
 * screen: a customer's message must never depend on mail being configured.
 */
const COUNT: CountForms = {
    ar: { one: "رسالة", two: "رسالتان", few: "رسائل", many: "رسالة" },
    en: { one: "message", other: "messages" },
};

const text = {
    ar: {
        filter: "الحالة",
        all: "الكل",
        new: "جديد",
        read: "مقروء",
        replied: "تم الرد",
        from: "من",
        subject: "الموضوع",
        open: "اقرأ",
        close: "إغلاق",
        markRead: "تعليم كمقروء",
        markReplied: "تعليم كمجاب",
        emailed: "أُرسلت بالبريد",
        notEmailed: "لم تُرسل بالبريد",
        empty: "لا توجد رسائل.",
        loading: "جارٍ التحميل…",
        prev: "السابق",
        next: "التالي",
        page: "صفحة",
        of: "من",
    },
    en: {
        filter: "State",
        all: "All",
        new: "New",
        read: "Read",
        replied: "Replied",
        from: "From",
        subject: "Subject",
        open: "Read",
        close: "Close",
        markRead: "Mark read",
        markReplied: "Mark replied",
        emailed: "Emailed",
        notEmailed: "Not emailed",
        empty: "No messages.",
        loading: "Loading…",
        prev: "Previous",
        next: "Next",
        page: "Page",
        of: "of",
    },
} as const;

export default function AdminMessages() {
    const { locale } = useLocale();
    const t = text[locale];

    const [rows, setRows] = useState<AdminMessage[]>([]);
    const [meta, setMeta] = useState<{ page?: number; totalPages?: number; total?: number }>({});
    const [page, setPage] = useState(1);
    const [state, setState] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data, meta: pageMeta } = await adminApi.messages({ page, limit: 10, status: state });
            setRows(data ?? []);
            setMeta(pageMeta ?? {});
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setLoading(false);
        }
    }, [page, state]);

    useEffect(() => {
        void load();
    }, [load]);

    const mark = async (message: AdminMessage, status: "read" | "replied") => {
        setBusyId(message._id);
        setError(null);
        try {
            const { data } = await adminApi.setMessageStatus(message._id, status);
            setRows((current) => current.map((row) => (row._id === message._id ? data : row)));
        } catch (problem) {
            setError(problem instanceof AdminError ? problem.message : String(problem));
        } finally {
            setBusyId(null);
        }
    };

    const chipClass = (value: AdminMessage["status"]) =>
        [
            "chip",
            value === "new"
                ? "bg-primary-fixed text-on-surface"
                : value === "replied"
                  ? "bg-secondary-container text-on-secondary-container"
                  : "bg-surface-dim text-on-surface-variant",
        ].join(" ");

    return (
        <section>
            <div className="flex flex-wrap items-center gap-space-sm">
                <label className="text-label-md text-on-surface-variant" htmlFor="message-status">
                    {t.filter}
                </label>
                <select
                    className="rounded-full bg-surface-container px-space-md py-space-sm text-label-md text-on-surface"
                    id="message-status"
                    onChange={(event) => {
                        setPage(1);
                        setState(event.target.value);
                    }}
                    value={state}
                >
                    <option value="all">{t.all}</option>
                    <option value="new">{t.new}</option>
                    <option value="read">{t.read}</option>
                    <option value="replied">{t.replied}</option>
                </select>
                {meta.total !== undefined && (
                    <span className="text-label-md text-on-surface-variant">
                        {countLabel(meta.total, COUNT, locale)}
                    </span>
                )}
            </div>

            {error && (
                <p className="mt-space-md rounded-xl bg-surface-container-high p-space-md text-body-md text-on-surface">
                    {error}
                </p>
            )}

            {loading ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.loading}</p>
            ) : rows.length === 0 ? (
                <p className="mt-space-lg text-body-md text-on-surface-variant">{t.empty}</p>
            ) : (
                <ul className="mt-space-md space-y-space-sm">
                    {rows.map((message) => {
                        const open = openId === message._id;
                        return (
                            <li className="card-soft p-space-md" key={message._id}>
                                <div className="flex flex-wrap items-center justify-between gap-space-sm">
                                    <div className="min-w-0">
                                        <p className="truncate text-label-lg text-on-surface">{message.subject}</p>
                                        <p className="text-label-md text-on-surface-variant">
                                            {t.from}: {message.name} ·{" "}
                                            <span dir="ltr">{message.email}</span>
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-space-sm">
                                        <span className={chipClass(message.status)}>{t[message.status]}</span>
                                        <span className="text-label-sm text-on-surface-variant">
                                            {message.emailed ? t.emailed : t.notEmailed}
                                        </span>
                                        <button
                                            className="btn-ghost"
                                            onClick={() => setOpenId(open ? null : message._id)}
                                            type="button"
                                        >
                                            {open ? t.close : t.open}
                                        </button>
                                    </div>
                                </div>

                                {open && (
                                    <div className="mt-space-md border-t border-outline-variant pt-space-md">
                                        <p className="whitespace-pre-wrap text-body-md text-on-surface">
                                            {message.message}
                                        </p>
                                        <div className="mt-space-md flex flex-wrap gap-space-sm">
                                            {message.status !== "read" && (
                                                <button
                                                    className="btn-secondary"
                                                    disabled={busyId === message._id}
                                                    onClick={() => void mark(message, "read")}
                                                    type="button"
                                                >
                                                    {t.markRead}
                                                </button>
                                            )}
                                            {message.status !== "replied" && (
                                                <button
                                                    className="btn-primary"
                                                    disabled={busyId === message._id}
                                                    onClick={() => void mark(message, "replied")}
                                                    type="button"
                                                >
                                                    {t.markReplied}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="mt-space-lg flex items-center justify-center gap-space-md">
                <button
                    className="btn-ghost"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    type="button"
                >
                    {t.prev}
                </button>
                <span className="text-label-md text-on-surface-variant">
                    {t.page} {meta.page ?? page}
                    {meta.totalPages ? ` ${t.of} ${meta.totalPages}` : ""}
                </span>
                <button
                    className="btn-ghost"
                    disabled={!!meta.totalPages && page >= meta.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                    type="button"
                >
                    {t.next}
                </button>
            </div>
        </section>
    );
}
