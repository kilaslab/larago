// Chart tooltip card. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { cn } from '@/lib/utils';

type Row = { label: string; value: string; color: string };

export default function TipCard({ title, rows, className = '' }: { title: string; rows: Row[]; className?: string }) {
    return (
        <div
            className={cn(
                'pointer-events-none min-w-40 rounded-[10px] border border-fu-tooltip-line bg-fu-tooltip px-3 py-2.5 shadow-fu-overlay',
                className,
            )}
        >
            <p className="text-[11px] text-fu-muted">{title}</p>
            <div className="mt-1.5 flex flex-col gap-1">
                {rows.map((row) => (
                    <div key={row.label} className="flex items-center gap-2 text-xs">
                        <span className="size-2 rounded-[3px]" style={{ background: row.color }}></span>
                        <span className="flex-1 text-fu-muted">{row.label}</span>
                        <span className="font-medium text-fu-ink tabular-nums">{row.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
