<script lang="ts">
    import { Link, router } from '@inertiajs/svelte';
    import {
        ArrowDown,
        ArrowUp,
        CornerDownRight,
        GripVertical,
        Menu as MenuIcon,
        Pencil,
        Plus,
        Search,
        Trash2,
        X,
    } from '@lucide/svelte';

    import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog.svelte';
    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import { getSidebarIcon } from '@/lib/sidebar-icons';
    import { cn } from '@/lib/utils';
    import type { SidebarMenu } from '@/types/sidebar-menu';

    interface MenuCardGroup {
        parent: SidebarMenu;
        children: SidebarMenu[];
    }

    function buildMenuGroups(list: SidebarMenu[]): { groups: MenuCardGroup[]; orphans: SidebarMenu[] } {
        const topLevel = list.filter((item) => item.parent_id === null);
        const topLevelIDs = new Set(topLevel.map((item) => item.id));
        // A plain Map: it lives only inside this function and is never reactive state.
        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const childrenByParent = new Map<number, SidebarMenu[]>();
        const orphans: SidebarMenu[] = [];

        for (const item of list) {
            if (item.parent_id === null) continue;
            if (topLevelIDs.has(item.parent_id)) {
                const siblings = childrenByParent.get(item.parent_id) ?? [];
                siblings.push(item);
                childrenByParent.set(item.parent_id, siblings);
            } else {
                orphans.push(item);
            }
        }

        return {
            groups: topLevel.map((parent) => ({
                parent,
                children: childrenByParent.get(parent.id) ?? [],
            })),
            orphans,
        };
    }

    let { menus, filters }: { menus: SidebarMenu[]; filters: { search: string } } = $props();

    // Writable deriveds: they follow the props and accept optimistic local updates.
    let items = $derived(menus);
    let search = $derived(filters.search ?? '');
    let draggedItem = $state<{ id: number; parentId: number | null } | null>(null);
    let dragOverId = $state<number | null>(null);
    let reordering = $state(false);
    let menuToDelete = $state<SidebarMenu | null>(null);
    let deleting = $state(false);

    const canReorder = $derived(!filters.search && !reordering);
    const built = $derived(buildMenuGroups(items));
    const groups = $derived(built.groups);
    const orphans = $derived(built.orphans);
    const parentList = $derived(groups.map((group) => group.parent));

    function handleSearch(e: SubmitEvent) {
        e.preventDefault();
        router.get('/sidebar-menus', search.trim() ? { search: search.trim() } : {}, {
            preserveState: true,
            replace: true,
        });
    }

    function handleClearSearch() {
        search = '';
        router.get('/sidebar-menus', {}, { preserveState: true, replace: true });
    }

    function persistSubsetOrder(reorderedSubset: SidebarMenu[]) {
        const subsetIDs = new Set(reorderedSubset.map((item) => item.id));
        const remaining = items.filter((item) => !subsetIDs.has(item.id));

        items = [...reorderedSubset, ...remaining];
        reordering = true;
        router.post(
            '/sidebar-menus/reorder',
            { ordered_ids: reorderedSubset.map((item) => item.id) },
            {
                preserveScroll: true,
                onFinish: () => (reordering = false),
                onError: () => (items = menus),
            },
        );
    }

    function handleDragStart(e: DragEvent, menu: SidebarMenu) {
        if (!canReorder) return;
        e.stopPropagation();
        draggedItem = { id: menu.id, parentId: menu.parent_id };
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(menu.id));
        }
    }

    function handleDragOver(e: DragEvent, target: SidebarMenu) {
        if (!canReorder || !draggedItem || draggedItem.parentId !== target.parent_id) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        if (dragOverId !== target.id) {
            dragOverId = target.id;
        }
    }

    function handleDrop(e: DragEvent, target: SidebarMenu, siblings: SidebarMenu[]) {
        e.preventDefault();
        e.stopPropagation();
        if (!canReorder || !draggedItem || draggedItem.parentId !== target.parent_id || draggedItem.id === target.id) {
            draggedItem = null;
            dragOverId = null;
            return;
        }

        const fromIndex = siblings.findIndex((item) => item.id === draggedItem!.id);
        const toIndex = siblings.findIndex((item) => item.id === target.id);
        draggedItem = null;
        dragOverId = null;

        if (fromIndex === -1 || toIndex === -1) return;

        const nextSiblings = [...siblings];
        const [moved] = nextSiblings.splice(fromIndex, 1);
        nextSiblings.splice(toIndex, 0, moved);
        persistSubsetOrder(nextSiblings);
    }

    function handleDragEnd() {
        draggedItem = null;
        dragOverId = null;
    }

    function moveSibling(siblings: SidebarMenu[], index: number, direction: -1 | 1) {
        if (!canReorder) return;
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= siblings.length) return;

        const nextSiblings = [...siblings];
        const [moved] = nextSiblings.splice(index, 1);
        nextSiblings.splice(targetIndex, 0, moved);
        persistSubsetOrder(nextSiblings);
    }

    function confirmDelete() {
        if (!menuToDelete) return;
        deleting = true;
        router.delete(`/sidebar-menus/${menuToDelete.id}`, {
            onFinish: () => {
                deleting = false;
                menuToDelete = null;
            },
        });
    }
</script>

{#snippet menuRow(menu: SidebarMenu, index: number, siblings: SidebarMenu[], isChild: boolean)}
    {@const Icon = getSidebarIcon(menu.icon)}
    {@const isDragging = draggedItem?.id === menu.id}
    {@const isDragOver =
        dragOverId === menu.id &&
        draggedItem !== null &&
        draggedItem.id !== menu.id &&
        draggedItem.parentId === menu.parent_id}
    <div
        role="listitem"
        draggable={canReorder}
        ondragstart={(e) => handleDragStart(e, menu)}
        ondragover={(e) => handleDragOver(e, menu)}
        ondrop={(e) => handleDrop(e, menu, siblings)}
        ondragend={handleDragEnd}
        class={cn(
            'flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between',
            isChild ? 'bg-muted/30' : 'bg-card shadow-xs',
            isDragOver
                ? 'border-primary ring-2 ring-primary/25'
                : 'border-border hover:border-border/80 hover:bg-muted/20',
            isDragging && 'opacity-50',
            canReorder && 'cursor-grab active:cursor-grabbing',
        )}
    >
        <div class="flex min-w-0 items-center gap-3">
            <span
                class={cn('shrink-0 text-muted-foreground', canReorder ? 'hover:text-foreground' : 'opacity-30')}
                title={canReorder ? 'Drag to reorder' : 'Clear search to reorder'}
            >
                <GripVertical class="size-4.5" />
            </span>

            {#if isChild}
                <CornerDownRight class="size-4 shrink-0 text-muted-foreground" />
            {/if}

            <span
                class={cn(
                    'flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary',
                    isChild ? 'size-8' : 'size-10',
                )}
            >
                <Icon class={isChild ? 'size-4' : 'size-5'} />
            </span>

            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-foreground">{menu.label}</span>
                    <span class="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        #{index + 1}
                    </span>
                    {#if menu.parent && !isChild}
                        <span class="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            Submenu of {menu.parent.label}
                        </span>
                    {/if}
                    {#if menu.is_active}
                        <span
                            class="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                        >
                            Active
                        </span>
                    {:else}
                        <span
                            class="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                            Inactive
                        </span>
                    {/if}
                </div>

                <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span class="font-mono">{menu.href}</span>
                    <span>&middot;</span>
                    {#if menu.user_access_levels && menu.user_access_levels.length > 0}
                        <div class="flex flex-wrap items-center gap-1">
                            {#each menu.user_access_levels as level (level.id)}
                                <span
                                    class="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                                >
                                    {level.name}
                                </span>
                            {/each}
                        </div>
                    {:else}
                        <span>All access levels</span>
                    {/if}
                </div>
            </div>
        </div>

        <div class="flex items-center justify-end gap-1 border-t border-border/60 pt-3 sm:border-t-0 sm:pt-0">
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!canReorder || index === 0}
                onclick={() => moveSibling(siblings, index, -1)}
                title="Move up"
                aria-label={`Move ${menu.label} up`}
            >
                <ArrowUp class="size-4" />
            </Button>
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!canReorder || index === siblings.length - 1}
                onclick={() => moveSibling(siblings, index, 1)}
                title="Move down"
                aria-label={`Move ${menu.label} down`}
            >
                <ArrowDown class="size-4" />
            </Button>
            <Link
                href={`/sidebar-menus/${menu.id}/edit`}
                class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                title="Edit menu"
                aria-label={`Edit ${menu.label}`}
            >
                <Pencil class="size-4" />
            </Link>
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onclick={() => (menuToDelete = menu)}
                title="Delete menu"
                aria-label={`Delete ${menu.label}`}
            >
                <Trash2 class="size-4" />
            </Button>
        </div>
    </div>
{/snippet}

<AppLayout>
    <div class="flex flex-col gap-6">
        <!-- Page Header -->
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <h2 class="text-xl font-semibold tracking-tight">Sidebar Menus</h2>
                <p class="mt-1 text-sm text-muted-foreground">
                    Drag and drop cards to reorder top-level menus or submenus, and assign access levels.
                </p>
            </div>
            <Link href="/sidebar-menus/create" class={buttonVariants()}>
                <Plus class="size-4" />
                Add Menu
            </Link>
        </div>

        <!-- Search Bar -->
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <form onsubmit={handleSearch} class="flex flex-wrap items-center gap-2">
                <div class="relative min-w-64 flex-1 sm:max-w-sm">
                    <Search
                        class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        type="text"
                        bind:value={search}
                        placeholder="Search by label or href..."
                        class="h-9 pr-8 pl-9"
                    />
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

            {#if filters.search}
                <p class="text-xs text-muted-foreground">Clear search to drag and reorder items.</p>
            {:else}
                <p class="text-xs text-muted-foreground">
                    {reordering ? 'Saving new order...' : `${items.length} menu item(s)`}
                </p>
            {/if}
        </div>

        <!-- Card-Based Draggable List -->
        {#if items.length === 0}
            <div
                class="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center shadow-xs"
            >
                <span class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <MenuIcon class="size-6" />
                </span>
                <h3 class="mt-4 text-base font-semibold">No sidebar menus found</h3>
                <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                    {filters.search
                        ? `No menus matched "${filters.search}". Try a different search term.`
                        : 'Get started by creating your first sidebar menu item.'}
                </p>
                <div class="mt-5 flex items-center gap-2.5">
                    {#if filters.search}
                        <Button variant="outline" onclick={handleClearSearch}>Clear Search</Button>
                    {/if}
                    <Link href="/sidebar-menus/create" class={buttonVariants()}>
                        <Plus class="size-4" />
                        Add Menu
                    </Link>
                </div>
            </div>
        {:else}
            <div class="flex flex-col gap-3" role="list">
                {#each groups as group, groupIndex (group.parent.id)}
                    <div class="flex flex-col gap-2">
                        {@render menuRow(group.parent, groupIndex, parentList, false)}
                        {#if group.children.length > 0}
                            <div class="ml-6 flex flex-col gap-2 border-l-2 border-border/70 pl-4" role="list">
                                {#each group.children as child, childIndex (child.id)}
                                    {@render menuRow(child, childIndex, group.children, true)}
                                {/each}
                            </div>
                        {/if}
                    </div>
                {/each}

                {#each orphans as orphan, index (orphan.id)}
                    {@render menuRow(orphan, index, orphans, false)}
                {/each}
            </div>
        {/if}
    </div>

    <ConfirmDeleteDialog
        open={menuToDelete !== null}
        title="Delete Sidebar Menu"
        confirmLabel="Delete Menu"
        processing={deleting}
        onConfirm={confirmDelete}
        onCancel={() => (menuToDelete = null)}
    >
        Are you sure you want to delete
        <span class="font-medium text-foreground">{menuToDelete?.label}</span>? Any submenus under it will also be
        removed.
    </ConfirmDeleteDialog>
</AppLayout>
