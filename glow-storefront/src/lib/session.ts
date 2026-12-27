/**
 * Where the JWT lives between page loads.
 *
 * localStorage rather than an http-only cookie, because the API issues the
 * token in a JSON body and has no cookie mode; a cookie would need a backend
 * change. That tradeoff is real: a token in localStorage is readable by any
 * script that manages to run on the page, so the app never renders untrusted
 * HTML and the token is dropped the moment the API answers 401.
 */
const TOKEN_KEY = "glow.token";

export const getToken = (): string | null => {
    try {
        return window.localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
};

export const setToken = (token: string): void => {
    try {
        window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
        /* private mode: the session simply does not survive a reload */
    }
};

export const clearToken = (): void => {
    try {
        window.localStorage.removeItem(TOKEN_KEY);
    } catch {
        /* nothing to clear */
    }
};
