import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, type Me, type RegisterResult } from "../lib/api";
import { clearToken, getToken, setToken } from "../lib/session";

interface AuthValue {
    user: Me | null;
    /** False until the stored token has been checked, so guards do not flash. */
    ready: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (input: { userName: string; email: string; password: string }) => Promise<RegisterResult>;
    signOut: () => Promise<void>;
    refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<Me | null>(null);
    const [ready, setReady] = useState(false);

    const refresh = useCallback(async () => {
        if (!getToken()) {
            setUser(null);
            return;
        }
        try {
            setUser(await api.me());
        } catch {
            clearToken();
            setUser(null);
        }
    }, []);

    useEffect(() => {
        let alive = true;
        (async () => {
            if (getToken()) {
                try {
                    const me = await api.me();
                    if (alive) setUser(me);
                } catch {
                    clearToken();
                    if (alive) setUser(null);
                }
            }
            if (alive) setReady(true);
        })();
        return () => {
            alive = false;
        };
    }, []);

    const signIn = useCallback(async (email: string, password: string) => {
        const token = await api.login({ email, password });
        setToken(token);
        setUser(await api.me());
    }, []);

    const signUp = useCallback(
        (input: { userName: string; email: string; password: string }) => api.register(input),
        []
    );

    const signOut = useCallback(async () => {
        try {
            await api.logout();
        } catch {
            /* the token may already be gone; either way the session ends here */
        }
        clearToken();
        setUser(null);
    }, []);

    const value = useMemo(
        () => ({ user, ready, signIn, signUp, signOut, refresh }),
        [user, ready, signIn, signUp, signOut, refresh]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used inside AuthProvider");
    return value;
}
