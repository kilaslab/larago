// Capacity / quota as tall pills. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import type { CSSProperties } from 'react';

import { mix, soft } from './chart-kit';

type Props = { value: number; max?: number; pills?: number; color?: string; label: string };

export default function PillMeter({ value, max = 100, pills = 24, color = 'var(--fu-accent)', label }: Props) {
    const on = Math.round((value / max) * pills);
    const filled: CSSProperties = {
        background: `linear-gradient(${mix(color, 0.13)}, ${color})`,
        boxShadow: `inset 0 0 0 1px ${mix(color, 0.22, '#000000')}, inset 0 1px 0 #ffffff4d`,
    };
    const empty: CSSProperties = { background: soft(color, 0.84) };

    return (
        <div className="w-full">
            <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[13px] text-fu-muted">{label}</span>
                <span className="text-sm font-medium text-fu-ink tabular-nums">
                    {value}
                    <span className="text-fu-faint"> / {max}</span>
                </span>
            </div>
            <div
                className="flex h-7 gap-[3px]"
                role="meter"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-label={label}
            >
                {Array.from({ length: pills }, (_, i) => i).map((i) => (
                    <span key={i} className="flex-1 rounded-full" style={i < on ? filled : empty}></span>
                ))}
            </div>
        </div>
    );
}
