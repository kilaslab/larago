<!-- Shared SVG defs for Loopo charts. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { mix, type ChartIds } from './chart-kit';

    let { ids, colors }: { ids: ChartIds; colors: Record<string, string> } = $props();
    let entries = $derived(Object.entries(colors));
</script>

<defs>
    {#each entries as [key, color] (key)}
        <linearGradient id={ids.grad(key)} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" style:stop-color={mix(color, 0.13)} />
            <stop offset="1" style:stop-color={color} />
        </linearGradient>
        <linearGradient id={ids.area(key)} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" style:stop-color={color} stop-opacity="0.16" />
            <stop offset="1" style:stop-color={color} stop-opacity="0" />
        </linearGradient>
    {/each}
    <pattern id={ids.hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="1.3" height="5" style:fill="var(--fu-mix, #fff)" opacity="0.6" />
    </pattern>
    <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="160%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.7" flood-color="#0d0d12" flood-opacity="0.09" />
    </filter>
</defs>
