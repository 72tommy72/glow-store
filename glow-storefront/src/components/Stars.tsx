import Icon from "./Icon";

/** Five stars with a half-step, matching the design's rating chips. */
export default function Stars({
    value,
    count,
    className = "",
}: {
    value: number;
    count?: number;
    className?: string;
}) {
    const rounded = Math.round(value * 2) / 2;

    return (
        <span className={`inline-flex items-center gap-1 ${className}`}>
            <span className="inline-flex items-center gap-0.5 text-tertiary-container">
                {[1, 2, 3, 4, 5].map((step) => {
                    const on = rounded >= step;
                    const half = !on && rounded >= step - 0.5;
                    return (
                        <span key={step} className="relative inline-block">
                            <Icon className="text-outline-variant" filled name="star" />
                            {(on || half) && (
                                <span
                                    className="absolute inset-y-0 start-0 overflow-hidden text-tertiary-container"
                                    style={{ width: half ? "50%" : "100%" }}
                                >
                                    <Icon filled name="star" />
                                </span>
                            )}
                        </span>
                    );
                })}
            </span>
            <span className="text-label-sm text-on-surface-variant">
                {value.toFixed(1)}
                {count !== undefined && ` (${count})`}
            </span>
        </span>
    );
}
