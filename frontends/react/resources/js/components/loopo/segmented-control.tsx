// Segmented radio control. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { useState } from 'react';

import { cn } from '@/lib/utils';

type Props = {
    options: string[];
    /** Controlled value. Leave it out to let the control keep its own state. */
    value?: string;
    /** Starting value when uncontrolled; defaults to the first option. */
    defaultValue?: string;
    label?: string;
    className?: string;
    onValueChange?: (value: string) => void;
};

export default function SegmentedControl({
    options,
    value: controlled,
    defaultValue,
    label = 'Options',
    className = '',
    onValueChange,
}: Props) {
    const [internal, setInternal] = useState(defaultValue ?? options[0]);
    const value = controlled ?? internal;
    const index = Math.max(0, options.indexOf(value));

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn('relative inline-grid h-8 rounded-fu-sm bg-fu-hover p-0.5', className)}
            style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
        >
            <span
                aria-hidden="true"
                className="absolute inset-y-0.5 left-0.5 rounded-[calc(var(--fu-radius-sm)-2px)] border border-fu-line bg-fu-surface shadow-fu-card transition-transform duration-200 ease-out"
                style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
            ></span>
            {options.map((option) => (
                <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={option === value}
                    onClick={() => {
                        setInternal(option);
                        onValueChange?.(option);
                    }}
                    className={cn(
                        'relative z-10 px-3 text-[13px] font-medium transition-colors',
                        option === value ? 'text-fu-ink' : 'text-fu-muted hover:text-fu-body',
                    )}
                >
                    {option}
                </button>
            ))}
        </div>
    );
}
