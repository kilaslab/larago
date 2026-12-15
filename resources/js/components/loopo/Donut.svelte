<!--
    Thick ring with rounded ends and gaps, centre value and a legend with shares.
    Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
-->
<script lang="ts">
    import { mix, type DonutSlice } from './chart-kit';

    let { data, caption = 'Total' }: { data: DonutSlice[]; caption?: string } = $props();

    const R = 70;
    const T = 18;
    const GAP = 6;

    let active = $state<number | null>(null);
    let total = $derived(data.reduce((s, d) => s + d.value, 0));
    let arcs = $derived.by(() => {
        let start = -90;
        return data.map((d) => {
            const sweep = (d.value / total) * 360 - GAP;
            const a0 = ((start + GAP / 2) * Math.PI) / 180;
            const a1 = ((start + GAP / 2 + sweep) * Math.PI) / 180;
            start += (d.value / total) * 360;
            const p = (a: number) => `${(90 + R * Math.cos(a)).toFixed(2)} ${(90 + R * Math.sin(a)).toFixed(2)}`;
            return { label: d.label, d: `M${p(a0)} A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${p(a1)}`, color: d.color };
        });
    });
    let shown = $derived(active === null ? null : data[active]);
</script>

<div class="flex w-full flex-wrap items-center gap-6">
    <svg viewBox="0 0 180 180" class="w-40 shrink-0" role="img" aria-label={caption}>
        <circle cx="90" cy="90" r={R} fill="none" style:stroke="var(--fu-track)" stroke-width={T} />
        {#each arcs as arc, i (arc.label)}
            <path
                d={arc.d}
                fill="none"
                style:stroke={arc.color}
                stroke-width={active === i ? T + 4 : T}
                stroke-linecap="round"
                opacity={active === null || active === i ? 1 : 0.35}
                class="transition-[opacity,stroke-width] duration-150"
                role="presentation"
                onpointerenter={() => (active = i)}
                onpointerleave={() => (active = null)}
            />
        {/each}
        <text x="90" y="86" text-anchor="middle" font-size="22" font-weight="500" style:fill="var(--fu-ink)">
            {(shown ? shown.value : total).toLocaleString()}
        </text>
        <text x="90" y="106" text-anchor="middle" font-size="11" style:fill="var(--fu-muted)">
            {shown ? shown.label : caption}
        </text>
    </svg>
    <ul class="flex min-w-48 flex-1 flex-col gap-2.5">
        {#each data as slice, i (slice.label)}
            <li
                class="flex items-center gap-2.5 text-[13px]"
                onpointerenter={() => (active = i)}
                onpointerleave={() => (active = null)}
            >
                <span
                    class="size-2.5 rounded-[3px]"
                    style:background="linear-gradient({mix(slice.color, 0.13)}, {slice.color})"
                ></span>
                <span class="flex-1 text-fu-body">{slice.label}</span>
                <span class="text-fu-muted tabular-nums">{Math.round((slice.value / total) * 100)}%</span>
                <span class="w-14 text-right font-medium text-fu-ink tabular-nums">{slice.value.toLocaleString()}</span>
            </li>
        {/each}
    </ul>
</div>
