import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "../i18n";
import { formatNumber } from "../lib/format";

interface PriceRangeProps {
    /** Lowest and highest price the catalogue actually holds, rounded out. */
    min: number;
    max: number;
    valueMin?: number;
    valueMax?: number;
    /** Called once the shopper stops moving a handle. */
    onCommit: (min: number | undefined, max: number | undefined) => void;
}

const STEP = 50;

/** The handle nearest the ceiling is drawn on top, so both stay grabbable. */
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/**
 * Two-handle price slider.
 *
 * The pair of native range inputs is the accessible way to do this: each handle
 * is a real slider a keyboard and a screen reader understand, and the browser
 * keeps them draggable. The track between them is painted underneath.
 *
 * The wrapper is LTR even in the Arabic layout. Prices read left to right in
 * both languages, and a range input under `dir="rtl"` puts its low end on the
 * right, which makes "from ... to ..." run backwards against the numbers.
 */
export default function PriceRange({ min, max, valueMin, valueMax, onCommit }: PriceRangeProps) {
    const { t, locale } = useLocale();
    const [low, setLow] = useState(valueMin ?? min);
    const [high, setHigh] = useState(valueMax ?? max);
    const timer = useRef<number | undefined>(undefined);

    /* The URL is the source of truth: back, forward and "clear all" all land
       here, and the handles have to follow them. */
    useEffect(() => {
        setLow(valueMin ?? min);
        setHigh(valueMax ?? max);
    }, [valueMin, valueMax, min, max]);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const commit = useCallback(
        (nextLow: number, nextHigh: number) => {
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => {
                onCommit(
                    nextLow <= min ? undefined : nextLow,
                    nextHigh >= max ? undefined : nextHigh
                );
            }, 320);
        },
        [min, max, onCommit]
    );

    const percent = useMemo(() => {
        const span = Math.max(1, max - min);
        return {
            low: ((low - min) / span) * 100,
            high: ((high - min) / span) * 100,
        };
    }, [low, high, min, max]);

    const number = (value: number) => formatNumber(value, locale);

    return (
        <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-3 text-label-sm">
                <span className="text-on-surface-variant">{t("filterPrice")}</span>
                <span className="font-semibold text-on-surface" dir="ltr">
                    {number(low)} – {number(high)} {locale === "ar" ? "ج.م" : "EGP"}
                </span>
            </div>

            <div className="relative h-6" dir="ltr">
                <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-container-high" />
                <span
                    className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary"
                    style={{ left: `${percent.low}%`, width: `${Math.max(0, percent.high - percent.low)}%` }}
                />

                <input
                    aria-label={t("priceFrom")}
                    className="range-input"
                    max={max}
                    min={min}
                    onChange={(event) => {
                        const next = clamp(Number(event.target.value), min, high - STEP);
                        setLow(next);
                        commit(next, high);
                    }}
                    step={STEP}
                    style={{ zIndex: percent.low > 90 ? 4 : 3 }}
                    type="range"
                    value={low}
                />
                <input
                    aria-label={t("priceTo")}
                    className="range-input"
                    max={max}
                    min={min}
                    onChange={(event) => {
                        const next = clamp(Number(event.target.value), low + STEP, max);
                        setHigh(next);
                        commit(low, next);
                    }}
                    step={STEP}
                    style={{ zIndex: 5 }}
                    type="range"
                    value={high}
                />
            </div>
        </div>
    );
}
