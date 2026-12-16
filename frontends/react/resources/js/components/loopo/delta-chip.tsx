// Up/down change pill. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { cn } from '@/lib/utils';

export default function DeltaChip({
    value,
    suffix = '%',
    className = '',
}: {
    value: number;
    suffix?: string;
    className?: string;
}) {
    const up = value >= 0;

    return (
        <span
            className={cn(
                'inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-[11px] font-medium tabular-nums',
                up ? 'bg-fu-positive-soft text-fu-positive-text' : 'bg-fu-negative-soft text-fu-negative-text',
                className,
            )}
        >
            <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className={up ? '' : 'rotate-180'}>
                <path d="M4 1.2 L7.2 6.4 H0.8 Z" fill="currentColor" />
            </svg>
            <span className="sr-only">{up ? 'Up' : 'Down'}</span>
            {`${Math.abs(value).toFixed(1)}${suffix}`}
        </span>
    );
}
