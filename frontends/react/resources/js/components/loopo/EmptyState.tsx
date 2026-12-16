// Empty state. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = { icon?: LucideIcon; title: string; description: string; action?: ReactNode };

export default function EmptyState({ icon: Icon = Inbox, title, description, action }: Props) {
    return (
        <div className="flex w-full flex-col items-center rounded-fu-lg border border-dashed border-fu-line-strong bg-fu-sunken px-6 py-10 text-center">
            <span className="relative mb-4 flex size-12 items-center justify-center rounded-fu-md border border-fu-line bg-fu-surface text-fu-ink shadow-fu-card">
                <Icon className="size-[22px]" />
            </span>
            <h3 className="text-[15px] font-medium tracking-[-0.01em] text-fu-ink">{title}</h3>
            <p className="mt-1 max-w-72 text-[13px] leading-relaxed text-fu-muted">{description}</p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
