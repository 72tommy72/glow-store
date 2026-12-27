import { useCallback, useEffect, useRef, useState } from "react";

interface AsyncState<T> {
    data: T | undefined;
    error: Error | undefined;
    loading: boolean;
    reload: () => void;
}

/**
 * Runs a fetcher and keeps the previous result on screen while the next one
 * loads, so filtering never blanks the grid. Aborts in-flight requests when the
 * dependency list changes, which is what stops a slow response for an old
 * filter overwriting a newer one.
 */
export function useAsync<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: unknown[]): AsyncState<T> {
    const [data, setData] = useState<T | undefined>(undefined);
    const [error, setError] = useState<Error | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    const [nonce, setNonce] = useState(0);
    const hasData = useRef(false);

    const reload = useCallback(() => setNonce((value) => value + 1), []);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(undefined);

        fetcher(controller.signal)
            .then((result) => {
                if (controller.signal.aborted) return;
                hasData.current = true;
                setData(result);
                setLoading(false);
            })
            .catch((cause: unknown) => {
                if (controller.signal.aborted) return;
                setError(cause instanceof Error ? cause : new Error("Request failed"));
                setLoading(false);
            });

        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, nonce]);

    return { data, error, loading, reload };
}
