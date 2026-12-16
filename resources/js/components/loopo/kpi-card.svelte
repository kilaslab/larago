<!-- KPI card: label + icon, value, delta pill and a sparkline well. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import type { LucideIcon } from '@lucide/svelte';
    import DeltaChip from './delta-chip.svelte';
    import { alpha, linePath, mix, seededSeries } from './chart-kit';

    type Props = {
        label: string;
        value: string;
        delta: number;
        icon?: LucideIcon;
        series?: number[];
        color?: string;
        caption?: string;
    };

    let { label, value, delta, icon: Icon, series, color, caption = 'vs last month' }: Props = $props();

    const uid = $props.id();
    const W = 120;
    const H = 36;

    let data = $derived(series ?? seededSeries(label.length * 13, 24, 100, delta >= 0 ? 2.2 : -1.6, 22));
    let c = $derived(color ?? (delta >= 0 ? 'var(--fu-positive)' : 'var(--fu-negative)'));
    let line = $derived.by(() => {
        const min = Math.min(...data);
        const max = Math.max(...data);
        return linePath(
            data.map((v, i) => [(i / (data.length - 1)) * W, H - ((v - min) / (max - min || 1)) * (H - 4) - 2]),
        );
    });
</script>

<div class="flex min-w-0 flex-col gap-3 rounded-fu-lg border border-fu-line bg-fu-surface p-3 shadow-fu-card">
    <div class="flex items-center gap-2 px-1 text-[13px] font-medium text-fu-body">
        {#if Icon}
            <span class="flex size-6 items-center justify-center rounded-fu-xs bg-fu-hover text-fu-muted">
                <Icon class="size-[15px]" />
            </span>
        {/if}
        {label}
    </div>
    <div class="flex items-end justify-between gap-3 rounded-fu-sm bg-fu-inset p-3 shadow-[0_0_1px_rgb(0_0_0/0.25)]">
        <div class="flex flex-col gap-1.5">
            <span class="text-xl font-medium tracking-[-0.02em] text-fu-ink tabular-nums">{value}</span>
            <span class="flex items-center gap-1.5 text-[11px] text-fu-muted">
                <DeltaChip value={delta} />
                {caption}
            </span>
        </div>
        <svg viewBox="0 0 {W} {H}" class="h-9 w-28 shrink-0" aria-hidden="true">
            <defs>
                <linearGradient id="k{uid}" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" style:stop-color={alpha(c, 0.22)} />
                    <stop offset="1" style:stop-color={alpha(c, 0)} />
                </linearGradient>
            </defs>
            <path d="{line} L{W} {H} L0 {H} Z" fill="url(#k{uid})" />
            <path
                d={line}
                fill="none"
                style:stroke={c}
                style:filter="drop-shadow(0 1px 1.5px {mix(c, 0.4)})"
                stroke-width="1.5"
                stroke-linejoin="round"
            />
        </svg>
    </div>
</div>
