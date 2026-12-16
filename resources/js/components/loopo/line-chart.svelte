<!--
    Trend line with soft area, dashed comparison, highlight band and one annotation.
    Ported from Loopo (LineHighlight) by Ingot UI (MIT), https://github.com/jubayer910/Loopo
-->
<script lang="ts">
    import ChartDefs from './chart-defs.svelte';
    import GridLines from './grid-lines.svelte';
    import TipCard from './tip-card.svelte';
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

    let {
        data,
        compare,
        ticks = [],
        pointLabel = (i) => `Point ${i + 1}`,
        color = 'var(--fu-accent)',
        title = 'Trend',
        seriesLabel = 'This period',
        compareLabel = 'Previous period',
        event,
        eventLabel,
        format = (v) => v.toLocaleString(),
    }: Props = $props();

    const uid = $props.id();
    const ids = chartIds(uid);
    const W = 560;
    const H = 200;

    let hover = $state<number | null>(null);

    let bounds = $derived.by(() => {
        const all = [...data, ...(compare ?? [])];
        return { min: Math.min(...all) * 0.9, max: Math.max(...all) * 1.08 };
    });
    const x = (i: number) => (i / (data.length - 1)) * W;
    const y = (v: number) => H - ((v - bounds.min) / (bounds.max - bounds.min || 1)) * H;
    const path = (s: number[]) => linePath(s.map((v, i) => [x(i), y(v)]));

    let marker = $derived(hover ?? event);

    function onmove(e: PointerEvent) {
        const r = (e.currentTarget as SVGElement).getBoundingClientRect();
        const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1));
        hover = Math.max(0, Math.min(data.length - 1, i));
    }
</script>

<div class="relative w-full">
    <svg
        viewBox="0 0 {W} {H + 24}"
        class="w-full overflow-visible"
        role="img"
        aria-label={title}
        onpointermove={onmove}
        onpointerleave={() => (hover = null)}
    >
        <ChartDefs {ids} colors={{ a: color }} />
        <GridLines width={W} height={H} rows={4} />
        <path d="{path(data)} L{W} {H} L0 {H} Z" fill="url(#{ids.area('a')})" />
        {#if compare}
            <path
                d={path(compare)}
                fill="none"
                style:stroke={soft(color, 0.55)}
                stroke-width="1.4"
                stroke-dasharray="4 4"
            />
        {/if}
        <path
            d={path(data)}
            fill="none"
            style:stroke={color}
            style:filter="drop-shadow(0 2px 3px {alpha(mix(color, 0.5), 0.4)})"
            stroke-width="1.6"
            stroke-linejoin="round"
        />
        {#if marker !== undefined && marker !== null}
            {@const mx = x(marker)}
            {@const my = y(data[marker])}
            <rect x={mx - 10} y={my} width="20" height={H - my} style:fill={color} opacity="0.07" rx="4" />
            <line x1={mx} x2={mx} y1={my} y2={H} style:stroke={color} stroke-dasharray="2 3" />
            <line x1={mx - 6} x2={mx + 6} y1={H} y2={H} style:stroke={color} stroke-width="2" stroke-linecap="round" />
            <circle cx={mx} cy={my} r="4.5" style:fill="var(--fu-surface)" style:stroke={color} stroke-width="2" />
        {/if}
        {#each ticks as tick, i (tick)}
            <text x={(i / ticks.length) * W + 4} y={H + 18} font-size="11" style:fill="var(--fu-axis)">{tick}</text>
        {/each}
    </svg>
    {#if hover !== null}
        <TipCard
            class="absolute top-0 {x(hover) > W / 2 ? 'left-0' : 'right-0'}"
            title={pointLabel(hover)}
            rows={[
                { label: seriesLabel, value: format(data[hover]), color },
                ...(compare ? [{ label: compareLabel, value: format(compare[hover]), color: soft(color, 0.55) }] : []),
            ]}
        />
    {:else if event !== undefined && eventLabel}
        <div
            class="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full bg-fu-ink px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-fu-surface"
            style:left="{(x(event) / W) * 100}%"
            style:top="{(y(data[event]) / (H + 24)) * 100 - 3}%"
        >
            {eventLabel}
        </div>
    {/if}
</div>
