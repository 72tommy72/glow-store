import type { Config } from "tailwindcss";
import { palette, radius, elevation, fontFamily, typeScale, layout } from "./src/design/tokens";

/**
 * Tailwind reads every value from src/design/tokens.ts so there is exactly one
 * place a colour, radius or shadow is defined. No CSS-variable indirection:
 * the Glow designs are single-theme (cream, light), so a token swap has nothing
 * to switch between and the indirection would only add a second place to drift.
 *
 * Logical properties only. `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`
 * and `text-start/end` are Tailwind's own and mirror from the document
 * direction, which is `dir="rtl"` in index.html. Physical `pl-*`/`pr-*`/
 * `left-*`/`right-*` are deliberately not used anywhere in this codebase, so
 * the Arabic-first layout needs no per-element overrides.
 */
export default {
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            colors: palette,
            borderRadius: radius,
            boxShadow: elevation,
            fontFamily: {
                sans: fontFamily.arabic,
                latin: fontFamily.latin,
                arabic: fontFamily.arabic,
            },
            fontSize: typeScale,
            spacing: layout,
            maxWidth: {
                "container-max": layout["container-max"],
                "container-wide": layout["container-wide"],
            },
            screens: {
                xs: "420px",
                sm: "640px",
                md: "768px",
                lg: "1024px",
                xl: "1280px",
                "2xl": "1440px",
            },
            keyframes: {
                "fade-up": {
                    from: { opacity: "0", transform: "translateY(12px)" },
                    to: { opacity: "1", transform: "none" },
                },
                marquee: {
                    from: { transform: "translateX(0)" },
                    to: { transform: "translateX(50%)" },
                },
            },
            animation: {
                "fade-up": "fade-up 520ms cubic-bezier(0.22, 1, 0.36, 1) both",
                marquee: "marquee 26s linear infinite",
            },
        },
    },
    plugins: [],
} satisfies Config;
