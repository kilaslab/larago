<!-- Dashed chart grid. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    let { width, height, rows, left = 0 }: { width: number; height: number; rows: number; left?: number } = $props();
    let lines = $derived(Array.from({ length: rows + 1 }, (_, i) => ({ y: (height / rows) * i, base: i === rows })));
</script>

<g>
    {#each lines as line (line.y)}
        <line
            x1={left}
            x2={width}
            y1={line.y}
            y2={line.y}
            style:stroke={line.base ? 'var(--fu-grid-base)' : 'var(--fu-grid)'}
            stroke-dasharray={line.base ? undefined : '3 3'}
        />
    {/each}
</g>
