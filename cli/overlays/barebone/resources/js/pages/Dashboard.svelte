<script lang="ts">
    import Rocket from '@lucide/svelte/icons/rocket';

    import { EmptyState } from '@/components/loopo';
    import { Button } from '@/components/ui/button';
    import AppLayout from '@/layouts/AppLayout.svelte';
</script>

<AppLayout>
    <div class="flex flex-col gap-6">
        <div>
            <h1 class="text-2xl font-medium tracking-[-0.03em] text-fu-ink">Dashboard</h1>
            <p class="mt-1 text-sm text-fu-muted">You are signed in. This page is yours to build.</p>
        </div>

        <EmptyState
            icon={Rocket}
            title="Nothing here yet"
            description="Add a page in resources/js/pages and a route in routes/web.go. The Loopo components in @/components/loopo are ready to use."
        >
            {#snippet action()}
                <Button href="https://github.com/underworld14/laravel-go-svelte" target="_blank" rel="noreferrer">
                    Read the docs
                </Button>
            {/snippet}
        </EmptyState>
    </div>
</AppLayout>
