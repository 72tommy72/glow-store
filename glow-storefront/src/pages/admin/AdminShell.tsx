import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../state/AuthContext";
import { useLocale } from "../../i18n";

/**
 * The shop's own management surface.
 *
 * Kept off the public navigation on purpose: a shopper never sees a link to it,
 * and the guard below refuses anyone whose role cannot manage the catalogue or
 * read orders. The API enforces the same rules on every call — this screen only
 * decides what is worth showing.
 */
const ALLOWED_ROLES = ["admin", "support", "catalogue", "finance"];

const text = {
    ar: {
        title: "إدارة المتجر",
        note: "هذه الشاشة لصاحب المتجر فقط. لا رابط لها في الموقع العام.",
        orders: "الطلبات",
        products: "المنتجات",
        messages: "الرسائل",
        denied: "الحساب الحالي لا يملك صلاحية إدارة المتجر.",
        deniedHint: "سجّل الخروج ثم ادخل بحساب المالك.",
        loading: "جارٍ التحقق من الصلاحية…",
        signedInAs: "الحساب",
    },
    en: {
        title: "Store admin",
        note: "For the shop owner only. Nothing in the public site links here.",
        orders: "Orders",
        products: "Products",
        messages: "Messages",
        denied: "This account cannot manage the store.",
        deniedHint: "Sign out and sign in with the owner account.",
        loading: "Checking permission…",
        signedInAs: "Signed in as",
    },
} as const;

export default function AdminShell() {
    const { user, ready } = useAuth();
    const { locale } = useLocale();
    const t = text[locale];

    if (!ready) {
        return (
            <div className="container-glow py-space-xl text-center text-body-md text-on-surface-variant">
                {t.loading}
            </div>
        );
    }

    const role = (user as { role?: string } | null)?.role ?? "user";
    if (!user || !ALLOWED_ROLES.includes(role)) {
        return (
            <div className="container-glow py-space-xl">
                <div className="card-soft mx-auto max-w-xl p-space-lg text-center">
                    <h1 className="text-title-lg text-on-surface">{t.denied}</h1>
                    <p className="mt-space-sm text-body-md text-on-surface-variant">{t.deniedHint}</p>
                </div>
            </div>
        );
    }

    const tab = ({ isActive }: { isActive: boolean }) =>
        [
            "chip px-space-md py-space-sm transition",
            isActive
                ? "bg-primary-container text-on-primary"
                : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high",
        ].join(" ");

    return (
        <div className="container-glow py-space-lg">
            <header className="flex flex-wrap items-end justify-between gap-space-md">
                <div>
                    <h1 className="text-headline-sm text-on-surface">{t.title}</h1>
                    <p className="mt-space-xs text-label-md text-on-surface-variant">{t.note}</p>
                </div>
                <p className="text-label-md text-on-surface-variant">
                    {t.signedInAs}: {user.email}
                </p>
            </header>

            <nav className="mt-space-lg flex flex-wrap gap-space-sm">
                <NavLink className={tab} end to="/admin">
                    {t.orders}
                </NavLink>
                <NavLink className={tab} to="/admin/products">
                    {t.products}
                </NavLink>
                <NavLink className={tab} to="/admin/messages">
                    {t.messages}
                </NavLink>
            </nav>

            <div className="mt-space-lg">
                <Outlet />
            </div>
        </div>
    );
}
