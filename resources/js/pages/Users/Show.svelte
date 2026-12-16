<script lang="ts">
    import { Link, router } from '@inertiajs/svelte';
    import { ArrowLeft, Mail, Pencil, Trash2 } from '@lucide/svelte';

    import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog.svelte';
    import { Button, buttonVariants } from '@/components/ui/button';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import type { User } from '@/types/user';

    let { user }: { user: User } = $props();

    let confirmingDelete = $state(false);
    let deleting = $state(false);

    function formatDateTime(iso: string): string {
        const date = new Date(iso);
        if (Number.isNaN(date.getTime())) return iso;
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(date);
    }

    function handleDelete() {
        deleting = true;
        router.delete(`/users/${user.id}`, {
            onFinish: () => {
                deleting = false;
                confirmingDelete = false;
            },
        });
    }
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6 flex items-center justify-between gap-4">
            <Link
                href="/users"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to users
            </Link>

            <div class="flex items-center gap-2">
                <Link href={`/users/${user.id}/edit`} class={buttonVariants({ variant: 'outline' })}>
                    <Pencil class="size-4" />
                    Edit
                </Link>
                <Button type="button" variant="destructive" onclick={() => (confirmingDelete = true)}>
                    <Trash2 class="size-4" />
                    Delete
                </Button>
            </div>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div class="flex items-start justify-between gap-4 border-b border-border pb-5">
                <div>
                    <h2 class="text-xl font-semibold tracking-tight">{user.name}</h2>
                    <p class="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Mail class="size-4" />
                        {user.email}
                    </p>
                </div>
                {#if user.email_verified_at}
                    <span
                        class="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                    >
                        Verified
                    </span>
                {:else}
                    <span
                        class="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                    >
                        Pending
                    </span>
                {/if}
            </div>

            <dl class="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                    <dt class="text-xs font-medium tracking-wider text-muted-foreground uppercase">User ID</dt>
                    <dd class="mt-1 text-sm font-medium">#{user.id}</dd>
                </div>
                <div>
                    <dt class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Email verified at
                    </dt>
                    <dd class="mt-1 text-sm">
                        {user.email_verified_at ? formatDateTime(user.email_verified_at) : 'Not verified'}
                    </dd>
                </div>
                <div>
                    <dt class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Created at</dt>
                    <dd class="mt-1 text-sm">{formatDateTime(user.created_at)}</dd>
                </div>
                <div>
                    <dt class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Last updated</dt>
                    <dd class="mt-1 text-sm">{formatDateTime(user.updated_at)}</dd>
                </div>
            </dl>
        </div>
    </div>

    <ConfirmDeleteDialog
        open={confirmingDelete}
        title="Delete user"
        confirmLabel="Delete user"
        processing={deleting}
        onConfirm={handleDelete}
        onCancel={() => (confirmingDelete = false)}
    >
        Are you sure you want to delete <span class="font-medium text-foreground">{user.name}</span>? This action cannot
        be undone.
    </ConfirmDeleteDialog>
</AppLayout>
