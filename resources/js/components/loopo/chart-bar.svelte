<!-- One finished bar, capsule or segment. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { mix, soft, type ChartIds } from './chart-kit';

    type Props = {
        x: number;
        y: number;
        w: number;
        h: number;
        r?: number;
        color: string;
        ids: ChartIds;
        gradKey: string;
        tint?: boolean;
        hatch?: boolean;
        opacity?: number;
    };

    let { x, y, w, h, r = 4, color, ids, gradKey, tint = false, hatch = false, opacity = 1 }: Props = $props();

    let rr = $derived(Math.min(r, w / 2, h / 2));
    let stroke = $derived(tint ? mix(color, 0.05, '#000000') : mix(color, 0.22, '#000000'));
</script>

{#if h > 0 && w > 0}
    <g filter="url(#{ids.shadow})" {opacity}>
        <rect
            {x}
            {y}
            width={w}
            height={h}
            rx={rr}
            style:fill={tint ? soft(color, 0.78) : `url(#${ids.grad(gradKey)})`}
        />
        {#if hatch}
            <rect {x} {y} width={w} height={h} rx={rr} fill="url(#{ids.hatch})" />
        {/if}
        <rect
            x={x + 0.5}
            y={y + 0.5}
            width={w - 1}
            height={h - 1}
            rx={Math.max(rr - 0.5, 0)}
            fill="none"
            style:stroke
            stroke-opacity={tint ? 0.2 : 0.38}
        />
        {#if h > 3 && w > 2 * rr}
            <line
                x1={x + rr}
                x2={x + w - rr}
                y1={y + 1.5}
                y2={y + 1.5}
                style:stroke={tint ? 'var(--fu-mix, #fff)' : '#fff'}
                stroke-opacity={tint ? 0.55 : 0.3}
            />
        {/if}
    </g>
{/if}
