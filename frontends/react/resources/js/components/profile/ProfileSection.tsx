import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export default function ProfileSection({
    title,
    description,
    tone = 'default',
    children,
}: {
    title: string;
    description: string;
    tone?: 'default' | 'danger';
    children: ReactNode;
}) {
    return (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-8">
            <div>
                <h2
                    className={cn(
                        'text-[15px] font-medium tracking-[-0.01em]',
                        tone === 'danger' && 'text-destructive',
                    )}
                >
                    {title}
                </h2>
                <p className="mt-1 text-sm text-fu-muted">{description}</p>
            </div>
            <div
                className={cn(
                    'rounded-xl border border-border bg-card p-6 shadow-xs',
                    tone === 'danger' && 'border-destructive/30',
                )}
            >
                {children}
            </div>
        </section>
    );
}
