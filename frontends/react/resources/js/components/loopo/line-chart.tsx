/*
 * Trend line with soft area, dashed comparison, highlight band and one annotation.
 * Ported from Loopo (LineHighlight) by Ingot UI (MIT), https://github.com/jubayer910/Loopo
 */
import { useId, useState, type PointerEvent } from 'react';

import ChartDefs from './chart-defs';
import GridLines from './grid-lines';
import TipCard from './tip-card';
import { alpha, chartIds, linePath, mix, soft } from './chart-kit';

type Props = {
    data: number[];
    compare?: number[];
    /** Axis labels, spread evenly under the chart. */
    ticks?: string[];
    /** Label for one point, shown in the tooltip. */
    pointLabel?: (index: number) => string;
    color?: string;
    title?: string;
    seriesLabel?: string;
    compareLabel?: string;
    /** Index of the annotated point. */
    event?: number;
    eventLabel?: string;
    format?: (value: number) => string;
};

const W = 560;
const H = 200;

const noTicks: string[] = [];
const defaultPointLabel = (i: number) => `Point ${i + 1}`;
const defaultFormat = (v: number) => v.toLocaleString();

export default function LineChart({
    data,
    compare,
    ticks = noTicks,
    pointLabel = defaultPointLabel,
    color = 'var(--fu-accent)',
    title = 'Trend',
    seriesLabel = 'This period',
    compareLabel = 'Previous period',
    event,
    eventLabel,
    format = defaultFormat,
}: Props) {
    const uid = useId();
    const ids = chartIds(uid);

    const [hover, setHover] = useState<number | null>(null);

    const all = [...data, ...(compare ?? [])];
    const bounds = { min: Math.min(...all) * 0.9, max: Math.max(...all) * 1.08 };
    const x = (i: number) => (i / (data.length - 1)) * W;
    const y = (v: number) => H - ((v - bounds.min) / (bounds.max - bounds.min || 1)) * H;
    const path = (s: number[]) => linePath(s.map((v, i) => [x(i), y(v)]));

    const marker = hover ?? event;

    function onMove(e: PointerEvent<SVGSVGElement>) {
        const r = e.currentTarget.getBoundingClientRect();
        const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1));
        setHover(Math.max(0, Math.min(data.length - 1, i)));
    }

    let markerShape = null;
    if (marker !== undefined && marker !== null) {
        const mx = x(marker);
        const my = y(data[marker]);
        markerShape = (
            <>
                <rect x={mx - 10} y={my} width="20" height={H - my} style={{ fill: color }} opacity="0.07" rx="4" />
                <line x1={mx} x2={mx} y1={my} y2={H} style={{ stroke: color }} strokeDasharray="2 3" />
                <line
                    x1={mx - 6}
                    x2={mx + 6}
                    y1={H}
                    y2={H}
                    style={{ stroke: color }}
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <circle cx={mx} cy={my} r="4.5" style={{ fill: 'var(--fu-surface)', stroke: color }} strokeWidth="2" />
            </>
        );
    }

    return (
        <div className="relative w-full">
            <svg
                viewBox={`0 0 ${W} ${H + 24}`}
                className="w-full overflow-visible"
                role="img"
                aria-label={title}
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
            >
                <ChartDefs ids={ids} colors={{ a: color }} />
                <GridLines width={W} height={H} rows={4} />
                <path d={`${path(data)} L${W} ${H} L0 ${H} Z`} fill={`url(#${ids.area('a')})`} />
                {compare && (
                    <path
                        d={path(compare)}
                        fill="none"
                        style={{ stroke: soft(color, 0.55) }}
                        strokeWidth="1.4"
                        strokeDasharray="4 4"
                    />
                )}
                <path
                    d={path(data)}
                    fill="none"
                    style={{ stroke: color, filter: `drop-shadow(0 2px 3px ${alpha(mix(color, 0.5), 0.4)})` }}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                />
                {markerShape}
                {ticks.map((tick, i) => (
                    <text
                        key={tick}
                        x={(i / ticks.length) * W + 4}
                        y={H + 18}
                        fontSize="11"
                        style={{ fill: 'var(--fu-axis)' }}
                    >
                        {tick}
                    </text>
                ))}
            </svg>
            {hover !== null ? (
                <TipCard
                    className={`absolute top-0 ${x(hover) > W / 2 ? 'left-0' : 'right-0'}`}
                    title={pointLabel(hover)}
                    rows={[
                        { label: seriesLabel, value: format(data[hover]), color },
                        ...(compare
                            ? [{ label: compareLabel, value: format(compare[hover]), color: soft(color, 0.55) }]
                            : []),
                    ]}
                />
            ) : (
                event !== undefined &&
                eventLabel && (
                    <div
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full bg-fu-ink px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-fu-surface"
                        style={{
                            left: `${(x(event) / W) * 100}%`,
                            top: `${(y(data[event]) / (H + 24)) * 100 - 3}%`,
                        }}
                    >
                        {eventLabel}
                    </div>
                )
            )}
        </div>
    );
}
