import { NavLink } from "react-router-dom";
import Icon from "./Icon";
import { useLocale } from "../i18n";
import { useAuth } from "../state/AuthContext";

const items = [
    { to: "/account", key: "accountProfile", icon: "user", end: true },
    { to: "/account/orders", key: "accountOrders", icon: "bag", end: false },
    { to: "/account/returns", key: "returnsTitle", icon: "refresh", end: false },
    { to: "/account/addresses", key: "accountAddresses", icon: "truck", end: false },
    { to: "/account/wishlist", key: "accountWishlist", icon: "heart", end: false },
] as const;

/** The account sidebar, from glow_web_11: it collapses to a row on mobile. */
export default function AccountNav() {
    const { t } = useLocale();
    const { user, signOut } = useAuth();

    return (
        <aside className="flex h-fit flex-col gap-1 md:sticky md:top-24">
            <div className="mb-2 flex items-center gap-2 px-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary">
                    <Icon className="text-[16px]" name="user" />
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-label-lg text-on-surface">{user?.userName ?? user?.email}</span>
                    <span className="block truncate text-label-sm text-on-surface-variant">{user?.email}</span>
                </span>
            </div>

            {items.map((item) => (
                <NavLink
                    className={({ isActive }) =>
                        `flex items-center gap-2 rounded-xl px-3 py-2 text-body-md transition ${
                            isActive ? "bg-primary-fixed text-on-primary-fixed" : "text-on-surface-variant hover:bg-surface-container"
                        }`
                    }
                    end={item.end}
                    key={item.to}
                    to={item.to}
                >
                    <Icon className="text-[16px]" name={item.icon} />
                    {t(item.key)}
                </NavLink>
            ))}

            <button
                className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-start text-body-md text-on-surface-variant hover:bg-surface-container hover:text-error"
                onClick={() => void signOut()}
                type="button"
            >
                <Icon className="text-[16px]" name="arrow" />
                {t("authSignOut")}
            </button>
        </aside>
    );
}
