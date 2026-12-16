<script lang="ts">
    import * as Avatar from '@/components/ui/avatar';
    import { cn } from '@/lib/utils';

    let {
        name,
        photoUrl = null,
        class: className,
    }: {
        name: string;
        photoUrl?: string | null;
        class?: string;
    } = $props();

    const initials = $derived(
        name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join(''),
    );
</script>

<!-- The initials show until the photo loads, and stay when there is none. -->
<Avatar.Root class={cn('size-8', className)}>
    {#if photoUrl}
        <Avatar.Image src={photoUrl} alt={name} />
    {/if}
    <Avatar.Fallback class="bg-fu-accent-soft text-xs font-medium text-fu-accent-text">{initials}</Avatar.Fallback>
</Avatar.Root>
