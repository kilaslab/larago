<!-- Rows that are their own bars. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { soft, type RankedRow } from './chart-kit';

    type Props = { rows: RankedRow[]; color?: string; title?: string; valueLabel?: string };
    let { rows, color = 'var(--fu-accent)', title = 'Top', valueLabel = 'Value' }: Props = $props();

    let max = $derived(Math.max(...rows.map((r) => r.value)));
</script>

<div class="w-full">
    <div class="mb-2 flex justify-between px-1 text-[11px] font-medium tracking-[0.04em] text-fu-faint uppercase">
        <span>{title}</span>
        <span>{valueLabel}</span>
    </div>
    <ul class="flex flex-col gap-1">
        {#each rows as row, i (row.label)}
            <li class="relative flex h-9 items-center overflow-hidden rounded-fu-sm px-2.5 text-[13px]">
                <span
                    class="absolute inset-y-0 left-0 rounded-fu-sm"
                    style:width="{(row.value / max) * 100}%"
                    style:background={soft(color, i === 0 ? 0.86 : 0.93)}
                    style:box-shadow="inset 0 0 0 1px {soft(color, 0.8)}"
                ></span>
                {#if row.code}
                    <span class="relative mr-2 w-6 font-fu-mono text-[11px] text-fu-muted">{row.code}</span>
                {/if}
                <span class="relative flex-1 text-fu-body">{row.label}</span>
                <span class="relative font-medium text-fu-ink tabular-nums">{row.value.toLocaleString()}</span>
            </li>
        {/each}
    </ul>
</div>
