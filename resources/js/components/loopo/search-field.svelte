<!-- Search input with shortcut hint. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import type { HTMLInputAttributes } from 'svelte/elements';
    import Search from '@lucide/svelte/icons/search';
    import { cn } from '@/lib/utils';

    type Props = HTMLInputAttributes & { shortcut?: string; ref?: HTMLInputElement | null };
    let {
        shortcut = '⌘K',
        class: className = '',
        placeholder = 'Search',
        value = $bindable(''),
        ref = $bindable(null),
        ...rest
    }: Props = $props();
</script>

<label
    class={cn(
        'flex h-9 w-full max-w-72 items-center gap-2 rounded-fu-sm border border-fu-line-strong bg-fu-surface pr-1.5 pl-2.5 text-sm transition-[border-color] focus-within:border-fu-accent',
        className,
    )}
>
    <Search class="size-4 shrink-0 text-fu-muted" />
    <input
        bind:this={ref}
        bind:value
        type="search"
        {placeholder}
        class="w-full min-w-0 bg-transparent text-fu-ink outline-none placeholder:text-fu-faint"
        {...rest}
    />
    {#if shortcut}
        <kbd
            class="rounded-fu-xs border border-fu-line bg-fu-sunken px-1.5 py-0.5 font-fu-mono text-[11px] text-fu-muted"
        >
            {shortcut}
        </kbd>
    {/if}
</label>
