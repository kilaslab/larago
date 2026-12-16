/*
 * Thick ring with rounded ends and gaps, centre value and a legend with shares.
 * Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
 */
import { useState } from 'react';

import { mix, type DonutSlice } from './chart-kit';

const R = 70;
const T = 18;
const GAP = 6;

function buildArcs(data: DonutSlice[], total: number) {
    let start = -90;
    return data.map((d) => {
        const sweep = (d.value / total) * 360 - GAP;
        const a0 = ((start + GAP / 2) * Math.PI) / 180;
        const a1 = ((start + GAP / 2 + sweep) * Math.PI) / 180;
        start += (d.value / total) * 360;
        const p = (a: number) => `${(90 + R * Math.cos(a)).toFixed(2)} ${(90 + R * Math.sin(a)).toFixed(2)}`;
        return { label: d.label, d: `M${p(a0)} A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${p(a1)}`, color: d.color };
    });
}

export default function Donut({ data, caption = 'Total' }: { data: DonutSlice[]; caption?: string }) {
    const [active, setActive] = useState<number | null>(null);
    const total = data.reduce((s, d) => s + d.value, 0);
    const arcs = buildArcs(data, total);
    const shown = active === null ? null : data[active];

    return (
        <div className="flex w-full flex-wrap items-center gap-6">
            <svg viewBox="0 0 180 180" className="w-40 shrink-0" role="img" aria-label={caption}>
                <circle cx="90" cy="90" r={R} fill="none" style={{ stroke: 'var(--fu-track)' }} strokeWidth={T} />
                {arcs.map((arc, i) => (
                    <path
                        key={arc.label}
                        d={arc.d}
                        fill="none"
                        style={{ stroke: arc.color }}
                        strokeWidth={active === i ? T + 4 : T}
                        strokeLinecap="round"
                        opacity={active === null || active === i ? 1 : 0.35}
                        className="transition-[opacity,stroke-width] duration-150"
                        role="presentation"
                        onPointerEnter={() => setActive(i)}
                        onPointerLeave={() => setActive(null)}
                    />
                ))}
                <text
                    x="90"
                    y="86"
                    textAnchor="middle"
                    fontSize="22"
                    fontWeight="500"
                    style={{ fill: 'var(--fu-ink)' }}
                >
                    {(shown ? shown.value : total).toLocaleString()}
                </text>
                <text x="90" y="106" textAnchor="middle" fontSize="11" style={{ fill: 'var(--fu-muted)' }}>
                    {shown ? shown.label : caption}
                </text>
            </svg>
            <ul className="flex min-w-48 flex-1 flex-col gap-2.5">
                {data.map((slice, i) => (
                    <li
                        key={slice.label}
                        className="flex items-center gap-2.5 text-[13px]"
                        onPointerEnter={() => setActive(i)}
                        onPointerLeave={() => setActive(null)}
                    >
                        <span
                            className="size-2.5 rounded-[3px]"
                            style={{ background: `linear-gradient(${mix(slice.color, 0.13)}, ${slice.color})` }}
                        ></span>
                        <span className="flex-1 text-fu-body">{slice.label}</span>
                        <span className="text-fu-muted tabular-nums">{Math.round((slice.value / total) * 100)}%</span>
                        <span className="w-14 text-right font-medium text-fu-ink tabular-nums">
                            {slice.value.toLocaleString()}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
