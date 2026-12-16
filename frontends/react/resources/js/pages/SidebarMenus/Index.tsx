import { Link, router } from '@inertiajs/react';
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
} from 'lucide-react';
import { type DragEvent, type FormEvent, useState } from 'react';

import ConfirmDeleteDialog from '@/components/ConfirmDeleteDialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/AppLayout';
import { getSidebarIcon } from '@/lib/sidebar-icons';
import { cn } from '@/lib/utils';
import type { SidebarMenu } from '@/types/sidebar-menu';

interface MenuCardGroup {
    parent: SidebarMenu;
    children: SidebarMenu[];
}

interface Filters {
    search: string;
}

function buildMenuGroups(list: SidebarMenu[]): { groups: MenuCardGroup[]; orphans: SidebarMenu[] } {
    const topLevel = list.filter((item) => item.parent_id === null);
    const topLevelIDs = new Set(topLevel.map((item) => item.id));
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

export default function Index({ menus, filters }: { menus: SidebarMenu[]; filters: Filters }) {
    // Local edits that follow the props: an override only applies while the prop it was made
    // against is still current, so a new server response replaces it without an effect.
    const [itemsOverride, setItemsOverride] = useState<{ source: SidebarMenu[]; value: SidebarMenu[] } | null>(null);
    const [searchOverride, setSearchOverride] = useState<{ source: Filters; value: string } | null>(null);
    const items = itemsOverride?.source === menus ? itemsOverride.value : menus;
    const search = searchOverride?.source === filters ? searchOverride.value : (filters.search ?? '');

    const [draggedItem, setDraggedItem] = useState<{ id: number; parentId: number | null } | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);
    const [reordering, setReordering] = useState(false);
    const [menuToDelete, setMenuToDelete] = useState<SidebarMenu | null>(null);
    const [deleting, setDeleting] = useState(false);

    const canReorder = !filters.search && !reordering;
    const { groups, orphans } = buildMenuGroups(items);
    const parentList = groups.map((group) => group.parent);

    function setSearch(value: string) {
        setSearchOverride({ source: filters, value });
    }

    function handleSearch(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        router.get('/sidebar-menus', search.trim() ? { search: search.trim() } : {}, {
            preserveState: true,
            replace: true,
        });
    }

    function handleClearSearch() {
        setSearch('');
        router.get('/sidebar-menus', {}, { preserveState: true, replace: true });
    }

    function persistSubsetOrder(reorderedSubset: SidebarMenu[]) {
        const subsetIDs = new Set(reorderedSubset.map((item) => item.id));
        const remaining = items.filter((item) => !subsetIDs.has(item.id));

        setItemsOverride({ source: menus, value: [...reorderedSubset, ...remaining] });
        setReordering(true);
        router.post(
            '/sidebar-menus/reorder',
            { ordered_ids: reorderedSubset.map((item) => item.id) },
            {
                preserveScroll: true,
                onFinish: () => setReordering(false),
                onError: () => setItemsOverride(null),
            },
        );
    }

    function handleDragStart(e: DragEvent<HTMLDivElement>, menu: SidebarMenu) {
        if (!canReorder) return;
        e.stopPropagation();
        setDraggedItem({ id: menu.id, parentId: menu.parent_id });
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(menu.id));
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>, target: SidebarMenu) {
        if (!canReorder || !draggedItem || draggedItem.parentId !== target.parent_id) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverId !== target.id) {
            setDragOverId(target.id);
        }
    }

    function handleDrop(e: DragEvent<HTMLDivElement>, target: SidebarMenu, siblings: SidebarMenu[]) {
        e.preventDefault();
        e.stopPropagation();
        if (!canReorder || !draggedItem || draggedItem.parentId !== target.parent_id || draggedItem.id === target.id) {
            setDraggedItem(null);
            setDragOverId(null);
            return;
        }

        const fromIndex = siblings.findIndex((item) => item.id === draggedItem.id);
        const toIndex = siblings.findIndex((item) => item.id === target.id);
        setDraggedItem(null);
        setDragOverId(null);

        if (fromIndex === -1 || toIndex === -1) return;

        const nextSiblings = [...siblings];
        const [moved] = nextSiblings.splice(fromIndex, 1);
        nextSiblings.splice(toIndex, 0, moved);
        persistSubsetOrder(nextSiblings);
    }

    function handleDragEnd() {
        setDraggedItem(null);
        setDragOverId(null);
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
        setDeleting(true);
        router.delete(`/sidebar-menus/${menuToDelete.id}`, {
            onFinish: () => {
                setDeleting(false);
                setMenuToDelete(null);
            },
        });
    }

    function renderMenuRow(menu: SidebarMenu, index: number, siblings: SidebarMenu[], isChild: boolean) {
        const Icon = getSidebarIcon(menu.icon);
        const isDragging = draggedItem?.id === menu.id;
        const isDragOver =
            dragOverId === menu.id &&
            draggedItem !== null &&
            draggedItem.id !== menu.id &&
            draggedItem.parentId === menu.parent_id;

        return (
            <div
                key={menu.id}
                role="listitem"
                draggable={canReorder}
                onDragStart={(e) => handleDragStart(e, menu)}
                onDragOver={(e) => handleDragOver(e, menu)}
                onDrop={(e) => handleDrop(e, menu, siblings)}
                onDragEnd={handleDragEnd}
                className={cn(
                    'flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between',
                    isChild ? 'bg-muted/30' : 'bg-card shadow-xs',
                    isDragOver
                        ? 'border-primary ring-2 ring-primary/25'
                        : 'border-border hover:border-border/80 hover:bg-muted/20',
                    isDragging && 'opacity-50',
                    canReorder && 'cursor-grab active:cursor-grabbing',
                )}
            >
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className={cn(
                            'shrink-0 text-muted-foreground',
                            canReorder ? 'hover:text-foreground' : 'opacity-30',
                        )}
                        title={canReorder ? 'Drag to reorder' : 'Clear search to reorder'}
                    >
                        <GripVertical className="size-4.5" />
                    </span>

                    {isChild && <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />}

                    <span
                        className={cn(
                            'flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary',
                            isChild ? 'size-8' : 'size-10',
                        )}
                    >
                        <Icon className={isChild ? 'size-4' : 'size-5'} />
                    </span>

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground">{menu.label}</span>
                            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                                #{index + 1}
                            </span>
                            {menu.parent && !isChild && (
                                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                    Submenu of {menu.parent.label}
                                </span>
                            )}
                            {menu.is_active ? (
                                <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                    Active
                                </span>
                            ) : (
                                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    Inactive
                                </span>
                            )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="font-mono">{menu.href}</span>
                            <span>&middot;</span>
                            {menu.user_access_levels && menu.user_access_levels.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1">
                                    {menu.user_access_levels.map((level) => (
                                        <span
                                            key={level.id}
                                            className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                                        >
                                            {level.name}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <span>All access levels</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-1 border-t border-border/60 pt-3 sm:border-t-0 sm:pt-0">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={!canReorder || index === 0}
                        onClick={() => moveSibling(siblings, index, -1)}
                        title="Move up"
                        aria-label={`Move ${menu.label} up`}
                    >
                        <ArrowUp className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={!canReorder || index === siblings.length - 1}
                        onClick={() => moveSibling(siblings, index, 1)}
                        title="Move down"
                        aria-label={`Move ${menu.label} down`}
                    >
                        <ArrowDown className="size-4" />
                    </Button>
                    <Link
                        href={`/sidebar-menus/${menu.id}/edit`}
                        className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                        title="Edit menu"
                        aria-label={`Edit ${menu.label}`}
                    >
                        <Pencil className="size-4" />
                    </Link>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setMenuToDelete(menu)}
                        title="Delete menu"
                        aria-label={`Delete ${menu.label}`}
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <AppLayout>
            <div className="flex flex-col gap-6">
                {/* Page Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="text-xl font-semibold tracking-tight">Sidebar Menus</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Drag and drop cards to reorder top-level menus or submenus, and assign access levels.
                        </p>
                    </div>
                    <Link href="/sidebar-menus/create" className={buttonVariants()}>
                        <Plus className="size-4" />
                        Add Menu
                    </Link>
                </div>

                {/* Search Bar */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-64 flex-1 sm:max-w-sm">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by label or href..."
                                className="h-9 pr-8 pl-9"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={handleClearSearch}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    aria-label="Clear search"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                        <Button type="submit" variant="outline">
                            Search
                        </Button>
                    </form>

                    {filters.search ? (
                        <p className="text-xs text-muted-foreground">Clear search to drag and reorder items.</p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            {reordering ? 'Saving new order...' : `${items.length} menu item(s)`}
                        </p>
                    )}
                </div>

                {/* Card-Based Draggable List */}
                {items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center shadow-xs">
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <MenuIcon className="size-6" />
                        </span>
                        <h3 className="mt-4 text-base font-semibold">No sidebar menus found</h3>
                        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                            {filters.search
                                ? `No menus matched "${filters.search}". Try a different search term.`
                                : 'Get started by creating your first sidebar menu item.'}
                        </p>
                        <div className="mt-5 flex items-center gap-2.5">
                            {filters.search && (
                                <Button type="button" variant="outline" onClick={handleClearSearch}>
                                    Clear Search
                                </Button>
                            )}
                            <Link href="/sidebar-menus/create" className={buttonVariants()}>
                                <Plus className="size-4" />
                                Add Menu
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-3" role="list">
                        {groups.map((group, groupIndex) => (
                            <div key={group.parent.id} className="flex flex-col gap-2">
                                {renderMenuRow(group.parent, groupIndex, parentList, false)}
                                {group.children.length > 0 && (
                                    <div
                                        className="ml-6 flex flex-col gap-2 border-l-2 border-border/70 pl-4"
                                        role="list"
                                    >
                                        {group.children.map((child, childIndex) =>
                                            renderMenuRow(child, childIndex, group.children, true),
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}

                        {orphans.map((orphan, index) => renderMenuRow(orphan, index, orphans, false))}
                    </div>
                )}
            </div>

            <ConfirmDeleteDialog
                open={menuToDelete !== null}
                title="Delete Sidebar Menu"
                confirmLabel="Delete Menu"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setMenuToDelete(null)}
            >
                Are you sure you want to delete{' '}
                <span className="font-medium text-foreground">{menuToDelete?.label}</span>? Any submenus under it will
                also be removed.
            </ConfirmDeleteDialog>
        </AppLayout>
    );
}
