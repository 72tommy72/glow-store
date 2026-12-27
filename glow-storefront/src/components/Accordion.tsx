import { useId, useState } from "react";
import type { ReactNode } from "react";
import Icon from "./Icon";

interface AccordionProps {
    title: string;
    children: ReactNode;
    defaultOpen?: boolean;
}

export default function Accordion({ title, children, defaultOpen = false }: AccordionProps) {
    const [open, setOpen] = useState(defaultOpen);
    const panelId = useId();

    return (
        <div className="border-b border-outline-variant">
            <button
                aria-controls={panelId}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-space-sm py-space-md text-start text-label-lg text-on-surface"
                onClick={() => setOpen((value) => !value)}
                type="button"
            >
                {title}
                <Icon
                    className={`text-[18px] text-on-surface-variant transition-transform ${
                        open ? "-rotate-90" : ""
                    }`}
                    name="chevron"
                />
            </button>
            <div
                className={`overflow-hidden transition-all duration-300 ${
                    open ? "max-h-[28rem] opacity-100" : "max-h-0 opacity-0"
                }`}
                id={panelId}
            >
                <div className="pb-space-md text-body-md text-on-surface-variant">{children}</div>
            </div>
        </div>
    );
}
