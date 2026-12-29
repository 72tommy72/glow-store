import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Icon from "./Icon";

export interface DropdownOption {
    value: string;
    label: string;
}

interface DropdownProps {
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    /** Read out by a screen reader; the trigger shows the current pick. */
    label: string;
    /** The closed control: it receives what is selected so it can print it. */
    trigger: (state: { open: boolean; selected?: DropdownOption }) => ReactNode;
    className?: string;
    panelClassName?: string;
}

/**
 * A list you open, instead of the browser's own select.
 *
 * The native select on the catalogue looked like plain text: the only thing
 * that said "you can change this" was an arrow the phone drew outside the
 * pill, so tapping the word did nothing visible. This keeps the shop's shape
 * (rounded, soft, coral check on the current row), opens on any tap of the
 * control, closes on a tap outside or Escape, and works from the keyboard.
 */
export default function Dropdown({
    value,
    options,
    onChange,
    label,
    trigger,
    className = "",
    panelClassName = "",
}: DropdownProps) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const box = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return undefined;

        const onPointer = (event: PointerEvent) => {
            if (!box.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                button.current?.focus();
            }
        };

        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    useEffect(() => {
        if (open) setActive(Math.max(0, options.findIndex((option) => option.value === value)));
    }, [open, value, options]);

    const pick = (next: string) => {
        onChange(next);
        setOpen(false);
        button.current?.focus();
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (!open && (event.key === "Enter" || event.key === " " || event.key === "ArrowDown")) {
            event.preventDefault();
            setOpen(true);
            return;
        }
        if (!open) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => Math.min(options.length - 1, index + 1));
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => Math.max(0, index - 1));
        }
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            const option = options[active];
            if (option) pick(option.value);
        }
    };

    return (
        <div className={`relative ${className}`} ref={box}>
            <button
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-label={label}
                className="w-full text-start"
                onClick={() => setOpen((value) => !value)}
                onKeyDown={onKeyDown}
                ref={button}
                type="button"
            >
                {trigger({ open, selected: options.find((option) => option.value === value) })}
            </button>

            {open && (
                <div
                    aria-label={label}
                    className={`absolute start-0 top-[calc(100%+6px)] z-50 max-h-[min(60vh,22rem)] overflow-y-auto rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-1 shadow-md ${panelClassName}`}
                    role="listbox"
                >
                    {options.map((option, index) => {
                        const on = option.value === value;
                        return (
                            <button
                                aria-selected={on}
                                className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-start text-label-md transition-colors ${
                                    on
                                        ? "bg-primary-fixed text-on-primary-fixed"
                                        : index === active
                                          ? "bg-surface-container"
                                          : "hover:bg-surface-container-low"
                                }`}
                                key={option.value}
                                onClick={() => pick(option.value)}
                                onMouseEnter={() => setActive(index)}
                                role="option"
                                type="button"
                            >
                                {on && (
                                    <Icon className="text-[18px] text-primary" name="check" />
                                )}
                                <span className="flex-1 truncate">{option.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
