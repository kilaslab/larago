<script lang="ts">
    import type { Snippet } from 'svelte';

    import { cn } from '@/lib/utils';

    let {
        title,
        description,
        tone = 'default',
        children,
    }: {
        title: string;
        description: string;
        tone?: 'default' | 'danger';
        children: Snippet;
    } = $props();
</script>

<section class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-8">
    <div>
        <h2 class={cn('text-[15px] font-medium tracking-[-0.01em]', tone === 'danger' && 'text-destructive')}>
            {title}
        </h2>
        <p class="mt-1 text-sm text-fu-muted">{description}</p>
    </div>
    <div
        class={cn(
            'rounded-xl border border-border bg-card p-6 shadow-xs',
            tone === 'danger' && 'border-destructive/30',
        )}
    >
        {@render children()}
    </div>
</section>
