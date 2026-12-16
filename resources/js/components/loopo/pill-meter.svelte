<!-- Capacity / quota as tall pills. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { mix, soft } from './chart-kit';

    type Props = { value: number; max?: number; pills?: number; color?: string; label: string };
    let { value, max = 100, pills = 24, color = 'var(--fu-accent)', label }: Props = $props();

    let on = $derived(Math.round((value / max) * pills));
    let filled = $derived(
        `background: linear-gradient(${mix(color, 0.13)}, ${color}); box-shadow: inset 0 0 0 1px ${mix(color, 0.22, '#000000')}, inset 0 1px 0 #ffffff4d`,
    );
</script>

<div class="w-full">
    <div class="mb-2 flex items-baseline justify-between">
        <span class="text-[13px] text-fu-muted">{label}</span>
        <span class="text-sm font-medium text-fu-ink tabular-nums">
            {value}<span class="text-fu-faint"> / {max}</span>
        </span>
    </div>
    <div
        class="flex h-7 gap-[3px]"
        role="meter"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label}
    >
        {#each Array.from({ length: pills }, (_, i) => i) as i (i)}
            <span class="flex-1 rounded-full" style={i < on ? filled : `background: ${soft(color, 0.84)}`}></span>
        {/each}
    </div>
</div>
