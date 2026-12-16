import { Link, usePage } from '@inertiajs/react';
import { Activity, Layers, Users } from 'lucide-react';
import type { ReactNode } from 'react';

import { KpiCard, PillMeter, seededSeries } from '@/components/loopo';
import { Toaster } from '@/components/ui/sonner';
import { useFlashToast } from '@/hooks/use-flash-toast';
import type { SharedProps } from '@/types/shared';

// Demo figures for the showcase panel. Replace with your own product story.
const signups = seededSeries(11, 24, 100, 2.4, 18);
const sessions = seededSeries(29, 24, 100, 1.8, 26);

export default function AuthLayout({
    heading,
    description,
    footer,
    children,
}: {
    heading: string;
    description?: string;
    footer?: ReactNode;
    children: ReactNode;
}) {
    const page = usePage();
    const shared = page.props as SharedProps;
    const appName = shared.name || 'Admin Panel';
    const flash = page.flash as Record<string, unknown> | undefined;
    const flashStatus =
        typeof flash?.status === 'string' ? flash.status : typeof shared.status === 'string' ? shared.status : null;

    useFlashToast();

    return (
        <>
            <div className="grid min-h-screen bg-fu-page text-fu-ink lg:grid-cols-2">
                <div className="flex flex-col px-6 py-8 sm:px-10">
                    <Link href="/" className="inline-flex items-center gap-2 self-start" aria-label={appName}>
                        <span className="flex size-7 items-center justify-center rounded-fu-sm text-fu-accent-ink shadow-fu-button [background:var(--fu-accent-grad)]">
                            <Layers className="size-[15px]" />
                        </span>
                        <span className="text-[15px] font-medium tracking-[-0.02em]">{appName}</span>
                    </Link>

                    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
                        <h1 className="text-2xl font-medium tracking-[-0.03em]">{heading}</h1>
                        {description && <p className="mt-1.5 text-sm text-fu-muted">{description}</p>}

                        {flashStatus && (
                            <div
                                role="status"
                                className="mt-6 rounded-fu-md border border-fu-line bg-fu-positive-soft px-4 py-3 text-sm font-medium text-fu-positive-text"
                            >
                                {flashStatus}
                            </div>
                        )}

                        <div className="mt-8">{children}</div>

                        {footer && <div className="mt-6 text-sm text-fu-muted">{footer}</div>}
                    </div>
                </div>

                <aside className="relative hidden overflow-hidden p-3 lg:block" aria-hidden="true">
                    <div
                        className="flex h-full flex-col justify-between overflow-hidden rounded-fu-xl border border-fu-line p-10"
                        style={{ background: 'linear-gradient(160deg, var(--fu-tint-1), var(--fu-page) 65%)' }}
                    >
                        <div className="max-w-md">
                            <p className="text-[13px] font-medium text-fu-accent-text">Ship your SaaS faster</p>
                            <p className="mt-2 text-3xl font-medium tracking-[-0.03em] text-fu-ink">
                                Auth, roles, dashboard and API, ready on day one.
                            </p>
                        </div>
                        <div className="grid max-w-lg gap-3">
                            <div className="grid grid-cols-2 gap-3">
                                <KpiCard label="New signups" value="2,184" delta={12.4} icon={Users} series={signups} />
                                <KpiCard label="Sessions" value="48.2k" delta={6.1} icon={Activity} series={sessions} />
                            </div>
                            <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
                                <PillMeter value={72} label="Monthly quota used" />
                            </div>
                        </div>
                    </div>
                </aside>
            </div>

            <Toaster richColors position="bottom-right" />
        </>
    );
}
