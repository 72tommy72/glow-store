import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ar, en, type Dictionary } from "./dictionaries";

export type Locale = "ar" | "en";

const DICTIONARIES: Record<Locale, Dictionary> = { ar, en };

/** Arabic is the default and the document's declared language. */
const DEFAULT_LOCALE: Locale = "ar";
const STORAGE_KEY = "glow.locale";

interface LocaleValue {
    locale: Locale;
    dir: "rtl" | "ltr";
    setLocale: (locale: Locale) => void;
    toggleLocale: () => void;
    /** Looks up a key and fills {placeholders}. Falls back to Arabic. */
    t: (key: keyof Dictionary, vars?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleValue | null>(null);

const readStoredLocale = (): Locale => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === "ar" || stored === "en") return stored;
    } catch {
        /* private mode: the default stands */
    }
    return DEFAULT_LOCALE;
};

export function LocaleProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>(readStoredLocale);
    const dir = locale === "ar" ? "rtl" : "ltr";

    /**
     * The document direction is the only switch in the layout. Every component
     * uses logical properties, so flipping `dir` mirrors the page without a
     * single per-element override.
     */
    useEffect(() => {
        const root = document.documentElement;
        root.lang = locale;
        root.dir = dir;
        document.title = locale === "ar" ? "جلو | Glow" : "Glow | جلو";
    }, [locale, dir]);

    const setLocale = useCallback((next: Locale) => {
        setLocaleState(next);
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            /* ignore */
        }
    }, []);

    const toggleLocale = useCallback(() => {
        setLocale(locale === "ar" ? "en" : "ar");
    }, [locale, setLocale]);

    const t = useCallback(
        (key: keyof Dictionary, vars?: Record<string, string | number>) => {
            const raw = DICTIONARIES[locale][key] ?? ar[key] ?? String(key);
            if (!vars) return raw;
            return Object.entries(vars).reduce(
                (acc, [name, value]) => acc.replaceAll(`{${name}}`, String(value)),
                raw
            );
        },
        [locale]
    );

    const value = useMemo<LocaleValue>(
        () => ({ locale, dir, setLocale, toggleLocale, t }),
        [locale, dir, setLocale, toggleLocale, t]
    );

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
    const context = useContext(LocaleContext);
    if (!context) throw new Error("useLocale must be used inside LocaleProvider");
    return context;
}

/** Shorthand for the common case. */
export const useT = () => useLocale().t;
