import { useState } from "react";
import { useLocale } from "../i18n";
import type { StoredImage } from "../lib/api";

interface GalleryProps {
    images: StoredImage[];
    name: string;
}

/**
 * Main image plus a thumbnail rail. The rail scrolls horizontally on mobile and
 * stacks vertically at md and up, always on the logical start side.
 */
export default function Gallery({ images, name }: GalleryProps) {
    const { t } = useLocale();
    const [active, setActive] = useState(0);
    const list = images.length ? images : [{ url: "" }];
    const current = list[Math.min(active, list.length - 1)];

    return (
        <div aria-label={t("galleryLabel")} className="flex flex-col gap-space-sm md:flex-row-reverse">
            <div className="media-4-5 flex-1 rounded-2xl shadow-md">
                {current.url ? (
                    <img
                        alt={t("galleryAlt", { name, n: active + 1 })}
                        className="h-full w-full object-cover"
                        src={current.url}
                    />
                ) : (
                    <span className="grid h-full w-full place-items-center text-label-md text-on-surface-variant">
                        —
                    </span>
                )}
            </div>

            {list.length > 1 && (
                <ul className="flex gap-space-sm overflow-x-auto no-scrollbar md:w-20 md:flex-col md:overflow-visible">
                    {list.map((image, index) => (
                        <li className="shrink-0" key={`${image.url}-${index}`}>
                            <button
                                aria-label={t("galleryAlt", { name, n: index + 1 })}
                                aria-pressed={index === active}
                                className={`block h-20 w-16 overflow-hidden rounded-lg border-2 transition md:h-24 md:w-full ${
                                    index === active
                                        ? "border-primary"
                                        : "border-transparent opacity-70 hover:opacity-100"
                                }`}
                                onClick={() => setActive(index)}
                                type="button"
                            >
                                <img
                                    alt=""
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                    src={image.url}
                                />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
