/**
 * GLOW design tokens.
 *
 * Every value here was read out of the design export, not chosen. The method:
 * each `code.html` in the 130-screen design set carries an inline
 * `tailwind.config` block; I extracted all 32 distinct blocks, compared them
 * key by key, and took the value that appears in the majority. 31 of the 32
 * agree exactly on every colour, so the palette below is what the design set
 * actually specifies rather than an interpretation of it.
 *
 * Two exceptions worth knowing, both typos in the export rather than choices:
 *   - `outline-variant` ships as "dec0b6" (no leading #) in 2 of 31 blocks.
 *   - `secondary-fixed` ships as "a0f1e7" (no leading #) in 5 of 31 blocks.
 * Tailwind silently drops an invalid colour, so those screens render a missing
 * border or a transparent chip. The corrected values are used here.
 *
 * Typefaces: 126 of 130 screens load Plus Jakarta Sans and nothing else. It has
 * no Arabic coverage, so on those screens the Arabic copy falls back to the
 * browser's default Arabic face. 4 screens (glow_18, glow_24, glow_26, glow_40)
 * load IBM Plex Sans Arabic alongside it, which reads as the designer noticing
 * the gap. This build uses Plus Jakarta Sans for Latin and IBM Plex Sans Arabic
 * for Arabic, and the pair is switched by language in index.css.
 */

/** Material-3-style role names, as exported. */
export const palette = {
    // Coral family
    primary: "#a43c12",
    "on-primary": "#ffffff",
    "primary-container": "#ff7f50",
    "on-primary-container": "#6c2000",
    "primary-fixed": "#ffdbcf",
    "primary-fixed-dim": "#ffb59c",
    "on-primary-fixed": "#380c00",
    "on-primary-fixed-variant": "#822800",
    "surface-tint": "#a43c12",
    "inverse-primary": "#ffb59c",

    // Teal family
    secondary: "#016a62",
    "on-secondary": "#ffffff",
    "secondary-container": "#9deee4",
    "on-secondary-container": "#0c6f66",
    "secondary-fixed": "#a0f1e7",
    "secondary-fixed-dim": "#84d5cb",
    "on-secondary-fixed": "#00201d",
    "on-secondary-fixed-variant": "#00504a",

    // Sun / warning family
    tertiary: "#705d00",
    "on-tertiary": "#ffffff",
    "tertiary-container": "#c1a200",
    "on-tertiary-container": "#463900",
    "tertiary-fixed": "#ffe16e",
    "tertiary-fixed-dim": "#e9c400",
    "on-tertiary-fixed": "#221b00",
    "on-tertiary-fixed-variant": "#544600",

    // Warm neutrals
    background: "#fff8f6",
    "on-background": "#281812",
    surface: "#fff8f6",
    "surface-bright": "#fff8f6",
    "surface-dim": "#f2d3ca",
    "surface-container-lowest": "#ffffff",
    "surface-container-low": "#fff1ec",
    "surface-container": "#ffe9e3",
    "surface-container-high": "#ffe2d9",
    "surface-container-highest": "#fbdcd2",
    "surface-variant": "#fbdcd2",
    "on-surface": "#281812",
    "on-surface-variant": "#57423b",
    "inverse-surface": "#3f2c26",
    "inverse-on-surface": "#ffede8",
    outline: "#8b7169",
    "outline-variant": "#dec0b6",

    // Status
    error: "#ba1a1a",
    "on-error": "#ffffff",
    "error-container": "#ffdad6",
    "on-error-container": "#93000a",
} as const;

export type ColorRole = keyof typeof palette;

/**
 * Radii. The export declares only four (DEFAULT, lg, xl, full) but the markup
 * also uses `rounded-2xl` and `rounded-3xl` from Tailwind's own scale, so the
 * effective set is the six below. `full` dominates the markup: 5,493 uses
 * against 1,773 for `xl` — this is a pill-and-card interface.
 */
export const radius = {
    none: "0px",
    sm: "0.125rem",
    DEFAULT: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
    xl: "0.75rem",
    "2xl": "1rem",
    "3xl": "1.5rem",
    full: "9999px",
} as const;

/**
 * Elevation. Every shadow in the export is the same coral hue (164,60,18) at
 * varying alpha, which is why the cards feel warm rather than grey. Twelve
 * distinct recipes appear; they collapse into five steps without losing the
 * look, plus a dedicated CTA lift that the export uses on primary buttons.
 */
export const elevation = {
    xs: "0 2px 8px rgba(164, 60, 18, 0.04)",
    sm: "0 4px 16px -2px rgba(164, 60, 18, 0.05)",
    md: "0 4px 16px -2px rgba(164, 60, 18, 0.06)",
    lg: "0 8px 24px -4px rgba(164, 60, 18, 0.08)",
    xl: "0 12px 28px -4px rgba(164, 60, 18, 0.12)",
    /** Primary-button lift. */
    cta: "0 4px 16px -2px rgba(164, 60, 18, 0.25)",
    /** Hover state for a card that is already raised. */
    "cta-hover": "0 8px 24px -4px rgba(164, 60, 18, 0.32)",
} as const;

export const fontFamily = {
    /** Latin. The only family 126 of 130 screens load. */
    latin: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
    /** Arabic. Loaded by 4 screens; chosen here as the primary face. */
    arabic: ["IBM Plex Sans Arabic", "Plus Jakarta Sans", "system-ui", "sans-serif"],
} as const;

/**
 * Type scale, exactly as exported: size / line-height / weight, with tracking
 * only where the export sets it. The markup also uses raw pixel sizes
 * (18px x1265, 20px x1094, 16px x771, 14px x426, 22px x368) which map onto
 * this scale rather than extending it.
 */
export const typeScale = {
    "label-sm": ["10px", { lineHeight: "14px", letterSpacing: "0.02em", fontWeight: "700" }],
    "label-md": ["12px", { lineHeight: "16px", fontWeight: "600" }],
    "label-lg": ["14px", { lineHeight: "20px", fontWeight: "700" }],
    "body-sm": ["12px", { lineHeight: "18px", fontWeight: "400" }],
    "body-md": ["14px", { lineHeight: "22px", fontWeight: "400" }],
    "body-lg": ["16px", { lineHeight: "26px", fontWeight: "400" }],
    "headline-sm": ["18px", { lineHeight: "26px", fontWeight: "600" }],
    "headline-md": ["20px", { lineHeight: "30px", fontWeight: "700" }],
    "headline-lg": ["26px", { lineHeight: "38px", fontWeight: "700" }],
    "display-lg": ["34px", { lineHeight: "48px", letterSpacing: "-0.02em", fontWeight: "800" }],
} as const;

/**
 * The export declares a mobile spacing scale (margin 1.5rem, gutter 1rem,
 * margin-mobile 1rem, gutter-mobile 0.75rem, space-xs..xl). Container width is
 * 1440px in 93 places and 1200px in 46, so both are available.
 */
export const layout = {
    "container-max": "1440px",
    "container-wide": "1200px",
    gutter: "1rem",
    "gutter-mobile": "0.75rem",
    margin: "1.5rem",
    "margin-mobile": "1rem",
    "space-xs": "0.25rem",
    "space-sm": "0.5rem",
    "space-md": "1rem",
    "space-lg": "1.5rem",
    "space-xl": "2rem",
    /** Header height, from the 64px bars in the app shell. */
    "header-h": "4rem",
} as const;
