<script lang="ts">
    import { Link, page } from '@inertiajs/svelte';
    import { Activity, Layers, Users } from '@lucide/svelte';
    import { ModeWatcher } from 'mode-watcher';
    import type { Snippet } from 'svelte';

    import { KpiCard, PillMeter, seededSeries } from '@/components/loopo';
    import { Toaster } from '@/components/ui/sonner';
    import { useFlashToast } from '@/lib/flash-toast.svelte';
    import type { SharedProps } from '@/types/shared';

    let {
        heading,
        description,
        children,
        footer,
    }: {
        heading: string;
        description: string;
        children: Snippet;
        footer?: Snippet;
    } = $props();

    const shared = $derived(page.props as SharedProps);
    const appName = $derived(shared.name || 'Admin Panel');
    const flashStatus = $derived(
        typeof page.flash?.status === 'string'
            ? page.flash.status
            : typeof shared.status === 'string'
              ? shared.status
              : null,
    );

    // Demo figures for the showcase panel. Replace with your own product story.
    const signups = seededSeries(11, 24, 100, 2.4, 18);
    const sessions = seededSeries(29, 24, 100, 1.8, 26);

    useFlashToast();
</script>

<ModeWatcher />

<div class="grid min-h-screen bg-fu-page text-fu-ink lg:grid-cols-2">
    <div class="flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" class="inline-flex items-center gap-2 self-start" aria-label={appName}>
            <span
                class="flex size-7 items-center justify-center rounded-fu-sm text-fu-accent-ink shadow-fu-button [background:var(--fu-accent-grad)]"
            >
                <Layers class="size-[15px]" />
            </span>
            <span class="text-[15px] font-medium tracking-[-0.02em]">{appName}</span>
        </Link>

        <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
            <h1 class="text-2xl font-medium tracking-[-0.03em]">{heading}</h1>
            <p class="mt-1.5 text-sm text-fu-muted">{description}</p>

            {#if flashStatus}
                <div
                    role="status"
                    class="mt-6 rounded-fu-md border border-fu-line bg-fu-positive-soft px-4 py-3 text-sm font-medium text-fu-positive-text"
                >
                    {flashStatus}
                </div>
            {/if}

            <div class="mt-8">{@render children()}</div>

            {#if footer}
                <div class="mt-6 text-sm text-fu-muted">{@render footer()}</div>
            {/if}
        </div>
    </div>

    <aside class="relative hidden overflow-hidden p-3 lg:block" aria-hidden="true">
        <div
            class="flex h-full flex-col justify-between overflow-hidden rounded-fu-xl border border-fu-line p-10"
            style:background="linear-gradient(160deg, var(--fu-tint-1), var(--fu-page) 65%)"
        >
            <div class="max-w-md">
                <p class="text-[13px] font-medium text-fu-accent-text">Ship your SaaS faster</p>
                <p class="mt-2 text-3xl font-medium tracking-[-0.03em] text-fu-ink">
                    Auth, roles, dashboard and API, ready on day one.
                </p>
            </div>
            <div class="grid max-w-lg gap-3">
                <div class="grid grid-cols-2 gap-3">
                    <KpiCard label="New signups" value="2,184" delta={12.4} icon={Users} series={signups} />
                    <KpiCard label="Sessions" value="48.2k" delta={6.1} icon={Activity} series={sessions} />
                </div>
                <div class="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
                    <PillMeter value={72} label="Monthly quota used" />
                </div>
            </div>
        </div>
    </aside>
</div>

<Toaster richColors position="bottom-right" />
