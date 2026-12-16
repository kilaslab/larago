<script lang="ts">
    import { Link } from '@inertiajs/svelte';

    import { buttonVariants } from '@/components/ui/button';
    import type { PaginationLink } from '@/types/user';

    let {
        links,
        from,
        to,
        total,
        noun,
    }: { links: PaginationLink[]; from: number | null; to: number | null; total: number; noun: string } = $props();
</script>

<div class="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3.5 sm:flex-row">
    <p class="text-xs text-muted-foreground">Showing {from ?? 0} to {to ?? 0} of {total} {noun}</p>
    <nav class="flex flex-wrap items-center gap-1" aria-label="Pagination">
        {#each links as link, index (index)}
            {#if link.url}
                <Link
                    href={link.url}
                    preserveState
                    aria-current={link.active ? 'page' : undefined}
                    class={buttonVariants({ variant: link.active ? 'default' : 'outline', size: 'sm' })}
                >
                    <!-- The labels come from the server's paginator, such as "&laquo; Previous". -->
                    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                    {@html link.label}
                </Link>
            {:else}
                <span class="inline-flex h-7 items-center px-2.5 text-xs text-muted-foreground opacity-50">
                    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                    {@html link.label}
                </span>
            {/if}
        {/each}
    </nav>
</div>
