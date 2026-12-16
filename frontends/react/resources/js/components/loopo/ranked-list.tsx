// Rows that are their own bars. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { soft, type RankedRow } from './chart-kit';

type Props = { rows: RankedRow[]; color?: string; title?: string; valueLabel?: string };

export default function RankedList({ rows, color = 'var(--fu-accent)', title = 'Top', valueLabel = 'Value' }: Props) {
    const max = Math.max(...rows.map((r) => r.value));

    return (
        <div className="w-full">
            <div className="mb-2 flex justify-between px-1 text-[11px] font-medium tracking-[0.04em] text-fu-faint uppercase">
                <span>{title}</span>
                <span>{valueLabel}</span>
            </div>
            <ul className="flex flex-col gap-1">
                {rows.map((row, i) => (
                    <li
                        key={row.label}
                        className="relative flex h-9 items-center overflow-hidden rounded-fu-sm px-2.5 text-[13px]"
                    >
                        <span
                            className="absolute inset-y-0 left-0 rounded-fu-sm"
                            style={{
                                width: `${(row.value / max) * 100}%`,
                                background: soft(color, i === 0 ? 0.86 : 0.93),
                                boxShadow: `inset 0 0 0 1px ${soft(color, 0.8)}`,
                            }}
                        ></span>
                        {row.code && (
                            <span className="relative mr-2 w-6 font-fu-mono text-[11px] text-fu-muted">{row.code}</span>
                        )}
                        <span className="relative flex-1 text-fu-body">{row.label}</span>
                        <span className="relative font-medium text-fu-ink tabular-nums">
                            {row.value.toLocaleString()}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
