<!-- Chart tooltip card. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { cn } from '@/lib/utils';

    type Row = { label: string; value: string; color: string };
    let { title, rows, class: className = '' }: { title: string; rows: Row[]; class?: string } = $props();
</script>

<div
    class={cn(
        'pointer-events-none min-w-40 rounded-[10px] border border-fu-tooltip-line bg-fu-tooltip px-3 py-2.5 shadow-fu-overlay',
        className,
    )}
>
    <p class="text-[11px] text-fu-muted">{title}</p>
    <div class="mt-1.5 flex flex-col gap-1">
        {#each rows as row (row.label)}
            <div class="flex items-center gap-2 text-xs">
                <span class="size-2 rounded-[3px]" style:background={row.color}></span>
                <span class="flex-1 text-fu-muted">{row.label}</span>
                <span class="font-medium text-fu-ink tabular-nums">{row.value}</span>
            </div>
        {/each}
    </div>
</div>
