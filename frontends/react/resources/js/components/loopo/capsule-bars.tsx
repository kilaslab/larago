/*
 * Capsules in full-height pale tracks; the focused period is saturated, the rest tint + hatch.
 * Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
 */
import { useId, useState } from 'react';

import ChartBar from './chart-bar';
import ChartDefs from './chart-defs';
import TipCard from './tip-card';
import { chartIds } from './chart-kit';

type Props = {
    data: number[];
    labels: string[];
    color?: string;
    title?: string;
    format?: (value: number) => string;
};

const W = 560;
const H = 200;
const gap = 14;

const defaultFormat = (v: number) => v.toLocaleString();

export default function CapsuleBars({
    data,
    labels,
    color = 'var(--fu-accent)',
    title = 'Value',
    format = defaultFormat,
}: Props) {
    const uid = useId();
    const ids = chartIds(uid);

    const [picked, setPicked] = useState<number | null>(null);
    const focus = picked ?? data.length - 1;
    const w = (W - gap * (data.length - 1)) / data.length;
    const max = Math.max(...data) * 1.08;

    return (
        <div className="relative w-full pt-16">
            <TipCard
                className="absolute top-0 left-0"
                title={labels[focus]}
                rows={[{ label: title, value: format(data[focus]), color }]}
            />
            <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full overflow-visible" role="img" aria-label={title}>
                <ChartDefs ids={ids} colors={{ a: color }} />
                {data.map((value, i) => {
                    const bx = i * (w + gap);
                    const h = (value / max) * H;
                    const on = i === focus;

                    return (
                        <g
                            key={labels[i]}
                            className="cursor-pointer"
                            role="button"
                            tabIndex={-1}
                            aria-label={`${labels[i]}: ${format(value)}`}
                            onPointerEnter={() => setPicked(i)}
                        >
                            <rect
                                x={bx}
                                y="0"
                                width={w}
                                height={H}
                                rx={w / 2}
                                style={{ fill: 'var(--fu-track-soft)' }}
                            />
                            <ChartBar
                                x={bx}
                                y={H - h}
                                w={w}
                                h={h}
                                r={w / 2}
                                color={color}
                                ids={ids}
                                gradKey="a"
                                tint={!on}
                                hatch={!on}
                            />
                            <text
                                x={bx + w / 2}
                                y={H + 18}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight={on ? 500 : 400}
                                style={{ fill: on ? 'var(--fu-ink)' : 'var(--fu-axis)' }}
                            >
                                {labels[i]}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
