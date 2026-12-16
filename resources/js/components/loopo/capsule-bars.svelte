<!--
    Capsules in full-height pale tracks; the focused period is saturated, the rest tint + hatch.
    Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
-->
<script lang="ts">
    import ChartBar from './chart-bar.svelte';
    import ChartDefs from './chart-defs.svelte';
    import TipCard from './tip-card.svelte';
    import { chartIds } from './chart-kit';

    type Props = {
        data: number[];
        labels: string[];
        color?: string;
        title?: string;
        format?: (value: number) => string;
    };

    let {
        data,
        labels,
        color = 'var(--fu-accent)',
        title = 'Value',
        format = (v) => v.toLocaleString(),
    }: Props = $props();

    const uid = $props.id();
    const ids = chartIds(uid);
    const W = 560;
    const H = 200;
    const gap = 14;

    let picked = $state<number | null>(null);
    let focus = $derived(picked ?? data.length - 1);
    let w = $derived((W - gap * (data.length - 1)) / data.length);
    let max = $derived(Math.max(...data) * 1.08);
</script>

<div class="relative w-full pt-16">
    <TipCard
        class="absolute top-0 left-0"
        title={labels[focus]}
        rows={[{ label: title, value: format(data[focus]), color }]}
    />
    <svg viewBox="0 0 {W} {H + 24}" class="w-full overflow-visible" role="img" aria-label={title}>
        <ChartDefs {ids} colors={{ a: color }} />
        {#each data as value, i (labels[i])}
            {@const bx = i * (w + gap)}
            {@const h = (value / max) * H}
            {@const on = i === focus}
            <g
                class="cursor-pointer"
                role="button"
                tabindex="-1"
                aria-label="{labels[i]}: {format(value)}"
                onpointerenter={() => (picked = i)}
            >
                <rect x={bx} y="0" width={w} height={H} rx={w / 2} style:fill="var(--fu-track-soft)" />
                <ChartBar x={bx} y={H - h} {w} {h} r={w / 2} {color} {ids} gradKey="a" tint={!on} hatch={!on} />
                <text
                    x={bx + w / 2}
                    y={H + 18}
                    text-anchor="middle"
                    font-size="11"
                    font-weight={on ? 500 : 400}
                    style:fill={on ? 'var(--fu-ink)' : 'var(--fu-axis)'}
                >
                    {labels[i]}
                </text>
            </g>
        {/each}
    </svg>
</div>
