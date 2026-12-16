<script lang="ts">
    import { Link, router } from '@inertiajs/svelte';
    import { Lock, Pencil, Plus, ShieldCheck, Trash2 } from '@lucide/svelte';

    import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog.svelte';
    import { Badge } from '@/components/ui/badge';
    import { Button, buttonVariants } from '@/components/ui/button';
    import * as Table from '@/components/ui/table';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import type { UserAccessLevel } from '@/types/sidebar-menu';

    let { accessLevels }: { accessLevels: UserAccessLevel[] } = $props();

    let levelToDelete = $state<UserAccessLevel | null>(null);
    let deleting = $state(false);

    function confirmDelete() {
        if (!levelToDelete) return;
        deleting = true;
        router.delete(`/user-access-levels/${levelToDelete.id}`, {
            onFinish: () => {
                deleting = false;
                levelToDelete = null;
            },
        });
    }
</script>

<AppLayout>
    <div class="flex flex-col gap-6">
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <h2 class="text-xl font-semibold tracking-tight">User access levels</h2>
                <p class="mt-1 text-sm text-muted-foreground">
                    Access levels used to differentiate user roles and sidebar menu visibility.
                </p>
            </div>
            <Link href="/user-access-levels/create" class={buttonVariants()}>
                <Plus class="size-4" />
                Add access level
            </Link>
        </div>

        <div class="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {#if accessLevels.length === 0}
                <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
                    <span class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <ShieldCheck class="size-6" />
                    </span>
                    <h3 class="mt-4 text-base font-semibold">No access levels found</h3>
                    <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                        Create a new user access level to start assigning roles and menu visibility.
                    </p>
                    <Link href="/user-access-levels/create" class={buttonVariants({ class: 'mt-5' })}>
                        <Plus class="size-4" />
                        Add access level
                    </Link>
                </div>
            {:else}
                <Table.Root class="text-left">
                    <Table.Header
                        class="border-b border-border bg-muted/50 text-xs font-medium tracking-wider text-muted-foreground uppercase"
                    >
                        <Table.Row class="hover:bg-transparent">
                            <Table.Head class="h-auto px-5 py-3.5 text-muted-foreground">Name</Table.Head>
                            <Table.Head class="h-auto px-5 py-3.5 text-muted-foreground">Slug</Table.Head>
                            <Table.Head class="h-auto px-5 py-3.5 text-muted-foreground">Level</Table.Head>
                            <Table.Head class="h-auto px-5 py-3.5 text-muted-foreground">Description</Table.Head>
                            <Table.Head class="h-auto px-5 py-3.5 text-right text-muted-foreground">Actions</Table.Head>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body class="divide-y divide-border">
                        {#each accessLevels as item (item.id)}
                            {@const isSuperAdmin = item.slug === 'super_admin'}
                            <Table.Row class="border-b-0 transition-colors hover:bg-muted/30">
                                <Table.Cell class="px-5 py-3.5 font-medium text-foreground">
                                    <div class="flex items-center gap-2">
                                        <span>{item.name}</span>
                                        {#if isSuperAdmin}
                                            <Badge variant="secondary" class="gap-1 text-[11px]">
                                                <Lock class="size-3" />
                                                Protected
                                            </Badge>
                                        {/if}
                                    </div>
                                </Table.Cell>
                                <Table.Cell class="px-5 py-3.5 font-mono text-xs text-muted-foreground">
                                    {item.slug}
                                </Table.Cell>
                                <Table.Cell class="px-5 py-3.5 text-muted-foreground">{item.level}</Table.Cell>
                                <Table.Cell class="px-5 py-3.5 text-muted-foreground">
                                    {item.description || '—'}
                                </Table.Cell>
                                <Table.Cell class="px-5 py-3.5">
                                    <div class="flex items-center justify-end gap-1.5">
                                        <Link
                                            href={`/user-access-levels/${item.id}/edit`}
                                            class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                                            title={`Edit ${item.name}`}
                                            aria-label={`Edit ${item.name}`}
                                        >
                                            <Pencil class="size-4" />
                                        </Link>
                                        {#if !isSuperAdmin}
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onclick={() => (levelToDelete = item)}
                                                class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                title={`Delete ${item.name}`}
                                                aria-label={`Delete ${item.name}`}
                                            >
                                                <Trash2 class="size-4" />
                                            </Button>
                                        {/if}
                                    </div>
                                </Table.Cell>
                            </Table.Row>
                        {/each}
                    </Table.Body>
                </Table.Root>
            {/if}
        </div>
    </div>

    <ConfirmDeleteDialog
        open={levelToDelete !== null}
        title="Delete access level"
        confirmLabel="Delete"
        processing={deleting}
        onConfirm={confirmDelete}
        onCancel={() => (levelToDelete = null)}
    >
        Are you sure you want to delete
        <span class="font-medium text-foreground">{levelToDelete?.name}</span>? Users assigned to this level will have
        their access level cleared.
    </ConfirmDeleteDialog>
</AppLayout>
