// KPI card: label + icon, value, delta pill and a sparkline well. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';

import DeltaChip from './delta-chip';
import { alpha, linePath, mix, seededSeries } from './chart-kit';

type Props = {
    label: string;
    value: string;
    delta: number;
    icon?: LucideIcon;
    series?: number[];
    color?: string;
    caption?: string;
};

const W = 120;
const H = 36;

export default function KpiCard({ label, value, delta, icon: Icon, series, color, caption = 'vs last month' }: Props) {
    // React ids contain characters that are not safe inside url(#...), so keep only the alphanumerics.
    const gradId = `k${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

    const data = series ?? seededSeries(label.length * 13, 24, 100, delta >= 0 ? 2.2 : -1.6, 22);
    const c = color ?? (delta >= 0 ? 'var(--fu-positive)' : 'var(--fu-negative)');
    const min = Math.min(...data);
    const max = Math.max(...data);
    const line = linePath(
        data.map((v, i) => [(i / (data.length - 1)) * W, H - ((v - min) / (max - min || 1)) * (H - 4) - 2]),
    );

    return (
        <div className="flex min-w-0 flex-col gap-3 rounded-fu-lg border border-fu-line bg-fu-surface p-3 shadow-fu-card">
            <div className="flex items-center gap-2 px-1 text-[13px] font-medium text-fu-body">
                {Icon && (
                    <span className="flex size-6 items-center justify-center rounded-fu-xs bg-fu-hover text-fu-muted">
                        <Icon className="size-[15px]" />
                    </span>
                )}
                {label}
            </div>
            <div className="flex items-end justify-between gap-3 rounded-fu-sm bg-fu-inset p-3 shadow-[0_0_1px_rgb(0_0_0/0.25)]">
                <div className="flex flex-col gap-1.5">
                    <span className="text-xl font-medium tracking-[-0.02em] text-fu-ink tabular-nums">{value}</span>
                    <span className="flex items-center gap-1.5 text-[11px] text-fu-muted">
                        <DeltaChip value={delta} />
                        {caption}
                    </span>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-28 shrink-0" aria-hidden="true">
                    <defs>
                        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0" style={{ stopColor: alpha(c, 0.22) }} />
                            <stop offset="1" style={{ stopColor: alpha(c, 0) }} />
                        </linearGradient>
                    </defs>
                    <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#${gradId})`} />
                    <path
                        d={line}
                        fill="none"
                        style={{ stroke: c, filter: `drop-shadow(0 1px 1.5px ${mix(c, 0.4)})` }}
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                    />
                </svg>
            </div>
        </div>
    );
}
