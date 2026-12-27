import Icon from "./Icon";

interface QuantityStepperProps {
    value: number;
    max: number;
    onChange: (next: number) => void;
    label: string;
}

/** Logical start/end padding keeps the +/- order correct in both directions. */
export default function QuantityStepper({ value, max, onChange, label }: QuantityStepperProps) {
    const clamp = (next: number) => Math.max(1, Math.min(max || 1, next));

    return (
        <div
            aria-label={label}
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest p-1"
            role="group"
        >
            <button
                aria-label="−"
                className="grid h-9 w-9 place-items-center rounded-full text-on-surface transition hover:bg-surface-container disabled:opacity-40"
                disabled={value <= 1}
                onClick={() => onChange(clamp(value - 1))}
                type="button"
            >
                <Icon className="text-[16px]" name="minus" />
            </button>
            <span aria-live="polite" className="min-w-6 text-center text-label-lg">
                {value}
            </span>
            <button
                aria-label="+"
                className="grid h-9 w-9 place-items-center rounded-full text-on-surface transition hover:bg-surface-container disabled:opacity-40"
                disabled={value >= (max || 1)}
                onClick={() => onChange(clamp(value + 1))}
                type="button"
            >
                <Icon className="text-[16px]" name="plus" />
            </button>
        </div>
    );
}
