<!-- Segmented radio control. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import { cn } from '@/lib/utils';

    type Props = {
        options: string[];
        value?: string;
        label?: string;
        class?: string;
        onchange?: (value: string) => void;
    };
    let {
        options,
        value = $bindable(options[0]),
        label = 'Options',
        class: className = '',
        onchange,
    }: Props = $props();

    let index = $derived(Math.max(0, options.indexOf(value)));
</script>

<div
    role="radiogroup"
    aria-label={label}
    class={cn('relative inline-grid h-8 rounded-fu-sm bg-fu-hover p-0.5', className)}
    style:grid-template-columns="repeat({options.length}, minmax(0, 1fr))"
>
    <span
        aria-hidden="true"
        class="absolute inset-y-0.5 left-0.5 rounded-[calc(var(--fu-radius-sm)-2px)] border border-fu-line bg-fu-surface shadow-fu-card transition-transform duration-200 ease-out"
        style:width="calc((100% - 4px) / {options.length})"
        style:transform="translateX({index * 100}%)"
    ></span>
    {#each options as option (option)}
        <button
            type="button"
            role="radio"
            aria-checked={option === value}
            onclick={() => {
                value = option;
                onchange?.(option);
            }}
            class={cn(
                'relative z-10 px-3 text-[13px] font-medium transition-colors',
                option === value ? 'text-fu-ink' : 'text-fu-muted hover:text-fu-body',
            )}
        >
            {option}
        </button>
    {/each}
</div>
