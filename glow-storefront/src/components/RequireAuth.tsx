import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

/**
 * Sends a signed-out visitor to the sign-in page and brings them back here
 * afterwards. Nothing renders while the stored token is still being checked,
 * which is what stops the sign-in page flashing for a signed-in shopper.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
    const { user, ready } = useAuth();
    const location = useLocation();

    if (!ready) {
        return <div className="container-glow py-space-xl text-center text-body-md text-on-surface-variant">…</div>;
    }

    if (!user) {
        const next = `${location.pathname}${location.search}`;
        return <Navigate replace to={`/login?next=${encodeURIComponent(next)}`} />;
    }

    return <>{children}</>;
}
