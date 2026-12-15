<!-- Empty state. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { LucideIcon } from '@lucide/svelte';
    import Inbox from '@lucide/svelte/icons/inbox';

    type Props = { icon?: LucideIcon; title: string; description: string; action?: Snippet };
    let { icon: Icon = Inbox, title, description, action }: Props = $props();
</script>

<div
    class="flex w-full flex-col items-center rounded-fu-lg border border-dashed border-fu-line-strong bg-fu-sunken px-6 py-10 text-center"
>
    <span
        class="relative mb-4 flex size-12 items-center justify-center rounded-fu-md border border-fu-line bg-fu-surface text-fu-ink shadow-fu-card"
    >
        <Icon class="size-[22px]" />
    </span>
    <h3 class="text-[15px] font-medium tracking-[-0.01em] text-fu-ink">{title}</h3>
    <p class="mt-1 max-w-72 text-[13px] leading-relaxed text-fu-muted">{description}</p>
    {#if action}
        <div class="mt-5">{@render action()}</div>
    {/if}
</div>
