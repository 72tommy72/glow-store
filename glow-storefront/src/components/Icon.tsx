/**
 * Inline SVG icon set.
 *
 * The designs use Google's Material Symbols font. Loading it would add a second
 * network request and a flash of unstyled glyph text, and only about fifteen
 * glyphs are ever used, so they are drawn here instead. Stroke icons inherit
 * `currentColor` and are sized in em, which keeps them aligned with whatever
 * type scale they sit in.
 *
 * Directional icons (chevrons, arrows) carry `dir-flip`, a single CSS rule that
 * mirrors them when the document is RTL. That is the only place direction is
 * handled outside of logical properties, and it lives in one rule rather than
 * on each element.
 */

export type IconName =
    | "search"
    | "bag"
    | "heart"
    | "user"
    | "menu"
    | "close"
    | "chevron"
    | "arrow"
    | "plus"
    | "minus"
    | "star"
    | "check"
    | "filter"
    | "truck"
    | "refresh"
    | "shield"
    | "sparkle"
    | "grid" | "mail";

const PATHS: Record<IconName, JSX.Element> = {
    search: (
        <>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
        </>
    ),
    bag: (
        <>
            <path d="M6 8h12l-1 12H7L6 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </>
    ),
    heart: <path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9Z" />,
    user: (
        <>
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
        </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    mail: (
        <>
            <rect height="14" rx="2" width="18" x="3" y="5" />
            <path d="m3.5 6.5 8.5 6 8.5-6" />
        </>
    ),
    chevron: <path d="m9 6 6 6-6 6" />,
    arrow: <path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    star: (
        <path d="m12 4 2.35 4.9 5.15.72-3.75 3.8.9 5.28L12 16.2l-4.65 2.5.9-5.28L4.5 9.62l5.15-.72L12 4Z" />
    ),
    check: <path d="m5 12.5 4.5 4.5L19 7" />,
    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
    truck: (
        <>
            <path d="M3 7h10v9H3zM13 10h4l3 3v3h-7z" />
            <circle cx="7" cy="18" r="1.6" />
            <circle cx="17" cy="18" r="1.6" />
        </>
    ),
    refresh: <path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4h-4" />,
    shield: <path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6l7-2.5Z" />,
    sparkle: <path d="M12 3v5m0 8v5M3 12h5m8 0h5M6.5 6.5l3 3m5 5 3 3m0-11-3 3m-5 5-3 3" />,
    grid: (
        <>
            <rect x="4" y="4" width="7" height="7" rx="1.5" />
            <rect x="13" y="4" width="7" height="7" rx="1.5" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" />
            <rect x="13" y="13" width="7" height="7" rx="1.5" />
        </>
    ),
};

/** Icons that point somewhere and must follow the writing direction. */
const DIRECTIONAL: IconName[] = ["chevron", "arrow"];

interface IconProps {
    name: IconName;
    className?: string;
    /** Filled icons (stars, badges) get a solid fill instead of a stroke. */
    filled?: boolean;
}

export default function Icon({ name, className = "", filled = false }: IconProps) {
    return (
        <svg
            aria-hidden="true"
            className={`inline-block h-[1.25em] w-[1.25em] shrink-0 ${
                DIRECTIONAL.includes(name) ? "dir-flip" : ""
            } ${className}`}
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={filled ? 0 : 1.6}
            viewBox="0 0 24 24"
        >
            {PATHS[name]}
        </svg>
    );
}
