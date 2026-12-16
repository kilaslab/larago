<script lang="ts">
    import { Link, router } from '@inertiajs/svelte';
    import { Eye, Pencil, Search, Trash2, UserPlus, Users as UsersIcon, X } from '@lucide/svelte';

    import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog.svelte';
    import Pagination from '@/components/Pagination.svelte';
    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import type { PaginatedUsers, User } from '@/types/user';

    let { users, filters }: { users: PaginatedUsers; filters: { search: string } } = $props();

    // svelte-ignore state_referenced_locally
    let search = $state(filters.search ?? '');
    let userToDelete = $state<User | null>(null);
    let deleting = $state(false);

    function getInitials(name: string): string {
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('');
    }

    function formatDate(iso: string): string {
        const date = new Date(iso);
        if (Number.isNaN(date.getTime())) return iso;
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        }).format(date);
    }

    function handleSearch(event: SubmitEvent) {
        event.preventDefault();
        router.get('/users', search.trim() ? { search: search.trim() } : {}, { preserveState: true, replace: true });
    }

    function handleClearSearch() {
        search = '';
        router.get('/users', {}, { preserveState: true, replace: true });
    }

    function confirmDelete() {
        if (!userToDelete) return;
        deleting = true;
        router.delete(`/users/${userToDelete.id}`, {
            onFinish: () => {
                deleting = false;
                userToDelete = null;
            },
        });
    }
</script>

<AppLayout>
    <div class="flex flex-col gap-6">
        <!-- Page Header -->
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <h2 class="text-xl font-semibold tracking-tight">User management</h2>
                <p class="mt-1 text-sm text-muted-foreground">Create, view, edit, and remove user accounts.</p>
            </div>
            <Link href="/users/create" class={buttonVariants()}>
                <UserPlus class="size-4" />
                Add user
            </Link>
        </div>

        <!-- Search Bar -->
        <form onsubmit={handleSearch} class="flex flex-wrap items-center gap-2">
            <div class="relative min-w-64 flex-1 sm:max-w-sm">
                <Search
                    class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input type="text" bind:value={search} placeholder="Search by name or email…" class="h-9 pr-8 pl-9" />
                {#if search}
                    <button
                        type="button"
                        onclick={handleClearSearch}
                        class="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label="Clear search"
                    >
                        <X class="size-4" />
                    </button>
                {/if}
            </div>
            <Button type="submit" variant="outline">Search</Button>
        </form>

        <!-- Users Table -->
        <div class="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {#if users.data.length === 0}
                <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
                    <span class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <UsersIcon class="size-6" />
                    </span>
                    <h3 class="mt-4 text-base font-semibold">No users found</h3>
                    <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                        {filters.search
                            ? `No users matched "${filters.search}". Try a different search term.`
                            : 'Get started by creating your first user account.'}
                    </p>
                    <div class="mt-5 flex items-center gap-2.5">
                        {#if filters.search}
                            <Button variant="outline" onclick={handleClearSearch}>Clear search</Button>
                        {/if}
                        <Link href="/users/create" class={buttonVariants()}>
                            <UserPlus class="size-4" />
                            Add user
                        </Link>
                    </div>
                </div>
            {:else}
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm">
                        <thead
                            class="border-b border-border bg-muted/50 text-xs font-medium tracking-wider text-muted-foreground uppercase"
                        >
                            <tr>
                                <th class="px-5 py-3.5">User</th>
                                <th class="px-5 py-3.5">Email</th>
                                <th class="px-5 py-3.5">Status</th>
                                <th class="px-5 py-3.5">Created</th>
                                <th class="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-border">
                            {#each users.data as user (user.id)}
                                <tr class="transition-colors hover:bg-muted/30">
                                    <td class="px-5 py-3.5">
                                        <div class="flex items-center gap-3">
                                            <span
                                                class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                                            >
                                                {getInitials(user.name)}
                                            </span>
                                            <Link href={`/users/${user.id}`} class="font-medium hover:underline">
                                                {user.name}
                                            </Link>
                                        </div>
                                    </td>
                                    <td class="px-5 py-3.5 text-muted-foreground">{user.email}</td>
                                    <td class="px-5 py-3.5">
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
                                    </td>
                                    <td class="px-5 py-3.5 text-muted-foreground">{formatDate(user.created_at)}</td>
                                    <td class="px-5 py-3.5">
                                        <div class="flex items-center justify-end gap-1.5">
                                            <Link
                                                href={`/users/${user.id}`}
                                                class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                                                title="View user"
                                                aria-label={`View ${user.name}`}
                                            >
                                                <Eye class="size-4" />
                                            </Link>
                                            <Link
                                                href={`/users/${user.id}/edit`}
                                                class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                                                title="Edit user"
                                                aria-label={`Edit ${user.name}`}
                                            >
                                                <Pencil class="size-4" />
                                            </Link>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                onclick={() => (userToDelete = user)}
                                                title="Delete user"
                                                aria-label={`Delete ${user.name}`}
                                            >
                                                <Trash2 class="size-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            {/if}

            {#if users.last_page > 1}
                <Pagination links={users.links} from={users.from} to={users.to} total={users.total} noun="users" />
            {/if}
        </div>
    </div>

    <ConfirmDeleteDialog
        open={userToDelete !== null}
        title="Delete user"
        confirmLabel="Delete user"
        processing={deleting}
        onConfirm={confirmDelete}
        onCancel={() => (userToDelete = null)}
    >
        Are you sure you want to delete <span class="font-medium text-foreground">{userToDelete?.name}</span>? This
        action cannot be undone.
    </ConfirmDeleteDialog>
</AppLayout>
