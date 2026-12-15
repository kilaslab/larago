<!-- Status pill. Ported from Loopo (Badge) by Ingot UI (MIT), https://github.com/jubayer910/Loopo -->
<script lang="ts" module>
    export type BadgeTone = 'neutral' | 'accent' | 'positive' | 'negative' | 'warning';
</script>

<script lang="ts">
    import type { Snippet } from 'svelte';
    import { cn } from '@/lib/utils';

    const tones: Record<BadgeTone, string> = {
        neutral: 'bg-fu-hover text-fu-body border-fu-line',
        accent: 'bg-fu-accent-soft text-fu-accent-text border-[color-mix(in_srgb,var(--fu-accent)_18%,transparent)]',
        positive:
            'bg-fu-positive-soft text-fu-positive-text border-[color-mix(in_srgb,var(--fu-positive)_18%,transparent)]',
        negative:
            'bg-fu-negative-soft text-fu-negative-text border-[color-mix(in_srgb,var(--fu-negative)_18%,transparent)]',
        warning:
            'bg-fu-warning-soft text-fu-warning-text border-[color-mix(in_srgb,var(--fu-warning)_20%,transparent)]',
    };

    let {
        tone = 'neutral',
        class: className = '',
        children,
    }: { tone?: BadgeTone; class?: string; children: Snippet } = $props();
</script>

<span
    class={cn(
        'inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-xs font-medium',
        tones[tone],
        className,
    )}
>
    {@render children()}
</span>
