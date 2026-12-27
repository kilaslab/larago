<script lang="ts">
    import { Link, page, router } from '@inertiajs/svelte';
    import {
        Check,
        ChevronDown,
        ChevronRight,
        ChevronsUpDown,
        KeyRound, // @lgs api-tokens
        Layers,
        LogOut,
        Menu,
        Moon,
        PanelLeftClose,
        PanelLeftOpen,
        Sun,
        UserRound,
        X,
    } from '@lucide/svelte';
    import { ModeWatcher, mode, setMode } from 'mode-watcher';
    import type { Snippet } from 'svelte';

    import { SearchField } from '@/components/loopo';
    import UserAvatar from '@/components/user-avatar.svelte';
    import * as DropdownMenu from '@/components/ui/dropdown-menu';
    import { Toaster } from '@/components/ui/sonner';
    import { useFlashToast } from '@/lib/flash-toast.svelte';
    import { getSidebarIcon } from '@/lib/sidebar-icons';
    import { cn } from '@/lib/utils';
    import type { SharedProps } from '@/types/shared';
    import type { SidebarMenu } from '@/types/sidebar-menu';

    let { children }: { children: Snippet } = $props();

    const fallbackNavItems: SidebarMenu[] = [
        {
            id: 1,
            parent_id: null,
            label: 'Dashboard',
            href: '/dashboard',
            icon: 'layout-dashboard',
            active_prefix: '/dashboard',
            sort_order: 1,
            is_active: true,
            created_at: '',
            updated_at: '',
        },
        // @lgs-if dashboard
        {
            id: 2,
            parent_id: null,
            label: 'Users',
            href: '/users',
            icon: 'users',
            active_prefix: '/users',
            sort_order: 2,
            is_active: true,
            created_at: '',
            updated_at: '',
        },
        {
            id: 3,
            parent_id: null,
            label: 'Sidebar Menus',
            href: '/sidebar-menus',
            icon: 'menu',
            active_prefix: '/sidebar-menus',
            sort_order: 3,
            is_active: true,
            created_at: '',
            updated_at: '',
        },
        // @lgs-end
        // @lgs-if ai
        {
            id: 4,
            parent_id: null,
            label: 'Assistant',
            href: '/assistant',
            icon: 'sparkles',
            active_prefix: '/assistant',
            sort_order: 4,
            is_active: true,
            created_at: '',
            updated_at: '',
        },
        // @lgs-end
    ];

    const shared = $derived(page.props as SharedProps);
    const appName = $derived(shared.name || 'Admin Panel');
    const currentUser = $derived(shared.auth?.user ?? null);
    const navItems = $derived(shared.sidebarMenus?.length ? shared.sidebarMenus : fallbackNavItems);
    const displayUser = $derived(currentUser ?? { name: 'Workspace Admin', email: 'admin@example.com' });

    let sidebarOpen = $state(false);
    let sidebarCollapsed = $state(false);
    let openSubmenus = $state<Record<number, boolean>>({});

    useFlashToast();

    function isActivePrefix(prefix: string): boolean {
        return prefix !== '#' && prefix !== '' && page.url.startsWith(prefix);
    }

    const currentTitle = $derived.by(() => {
        for (const item of navItems) {
            const child = item.children?.find((c) => isActivePrefix(c.active_prefix || c.href));
            if (child) return child.label;
            if (isActivePrefix(item.active_prefix || item.href)) return item.label;
        }
        return page.component.split('/').at(-1) ?? '';
    });

    // Loopo sidebar item: active surface with a hairline, muted otherwise.
    const itemClass = (active: boolean) =>
        cn(
            'group flex h-9 w-full items-center gap-2.5 rounded-fu-md border px-2.5 text-left text-[13px] font-medium transition-colors',
            sidebarCollapsed && 'lg:justify-center lg:px-0',
            active
                ? 'border-fu-line-strong bg-fu-selected text-fu-ink'
                : 'border-transparent text-fu-muted hover:bg-fu-hover hover:text-fu-body',
        );
</script>

<ModeWatcher />

<div class="flex min-h-screen bg-fu-page text-fu-ink">
    {#if sidebarOpen}
        <button
            type="button"
            class="fixed inset-0 z-40 bg-fu-scrim backdrop-blur-xs lg:hidden"
            aria-label="Close navigation menu"
            onclick={() => (sidebarOpen = false)}
        ></button>
    {/if}

    <aside
        class={cn(
            'fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-5 bg-fu-page p-3 transition-all duration-300 ease-out lg:sticky lg:top-0 lg:h-screen',
            sidebarOpen ? 'translate-x-0 shadow-fu-overlay' : '-translate-x-full lg:translate-x-0',
            sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-60',
        )}
    >
        <div
            class={cn(
                'flex items-center gap-2 px-2 pt-1',
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : 'justify-between',
            )}
        >
            <Link href="/dashboard" class="flex min-w-0 items-center gap-2" title={appName}>
                <span
                    class="flex size-7 shrink-0 items-center justify-center rounded-fu-sm text-fu-accent-ink shadow-fu-button [background:var(--fu-accent-grad)]"
                >
                    <Layers class="size-[15px]" />
                </span>
                <span
                    class={cn('truncate text-[15px] font-medium tracking-[-0.02em]', sidebarCollapsed && 'lg:hidden')}
                >
                    {appName}
                </span>
            </Link>

            {#if !sidebarCollapsed}
                <button
                    type="button"
                    onclick={() => (sidebarCollapsed = true)}
                    class="hidden rounded-fu-xs p-1.5 text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-body lg:inline-flex"
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                >
                    <PanelLeftClose class="size-4" />
                </button>
            {/if}

            <button
                type="button"
                onclick={() => (sidebarOpen = false)}
                class="rounded-fu-xs p-1.5 text-fu-muted hover:bg-fu-hover lg:hidden"
                aria-label="Close navigation menu"
            >
                <X class="size-5" />
            </button>
        </div>

        {#if sidebarCollapsed}
            <button
                type="button"
                onclick={() => (sidebarCollapsed = false)}
                class="mx-auto hidden rounded-fu-xs p-1.5 text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-body lg:inline-flex"
                title="Expand sidebar"
                aria-label="Expand sidebar"
            >
                <PanelLeftOpen class="size-4" />
            </button>
        {/if}

        <nav class="flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Main">
            <p
                class={cn(
                    'px-2.5 pb-1 text-[11px] font-medium tracking-[0.05em] text-fu-faint uppercase',
                    sidebarCollapsed && 'lg:hidden',
                )}
            >
                Workspace
            </p>
            {#each navItems as item (item.id)}
                {@const hasChildren = Boolean(item.children?.length)}
                {@const childActive =
                    item.children?.some((child: SidebarMenu) =>
                        page.url.startsWith(child.active_prefix || child.href),
                    ) ?? false}
                {@const active = childActive || isActivePrefix(item.active_prefix || item.href)}
                {@const isOpen = openSubmenus[item.id] ?? childActive}
                {@const Icon = getSidebarIcon(item.icon)}

                {#if hasChildren}
                    <button
                        type="button"
                        onclick={() => {
                            if (sidebarCollapsed) {
                                sidebarCollapsed = false;
                                openSubmenus[item.id] = true;
                                return;
                            }
                            openSubmenus[item.id] = !isOpen;
                        }}
                        title={sidebarCollapsed ? item.label : undefined}
                        aria-expanded={isOpen}
                        class={itemClass(active && !isOpen)}
                    >
                        <Icon class="size-[17px] shrink-0" />
                        <span class={cn('flex-1 truncate', sidebarCollapsed && 'lg:hidden')}>{item.label}</span>
                        <ChevronDown
                            class={cn(
                                'size-4 shrink-0 text-fu-faint transition-transform duration-200',
                                sidebarCollapsed && 'lg:hidden',
                                !isOpen && '-rotate-90',
                            )}
                        />
                    </button>
                    {#if !sidebarCollapsed && isOpen}
                        <div class="ml-[18px] flex flex-col gap-0.5 border-l border-fu-line pl-2">
                            {#each item.children ?? [] as child (child.id)}
                                {@const isChildActive = isActivePrefix(child.active_prefix || child.href)}
                                {@const ChildIcon = getSidebarIcon(child.icon)}
                                <Link
                                    href={child.href}
                                    onclick={() => (sidebarOpen = false)}
                                    aria-current={isChildActive ? 'page' : undefined}
                                    class={itemClass(isChildActive)}
                                >
                                    <ChildIcon class="size-[15px] shrink-0" />
                                    <span class="truncate">{child.label}</span>
                                </Link>
                            {/each}
                        </div>
                    {/if}
                {:else}
                    <Link
                        href={item.href}
                        onclick={() => (sidebarOpen = false)}
                        title={sidebarCollapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        class={itemClass(active)}
                    >
                        <Icon class="size-[17px] shrink-0" />
                        <span class={cn('flex-1 truncate', sidebarCollapsed && 'lg:hidden')}>{item.label}</span>
                    </Link>
                {/if}
            {/each}
        </nav>

        <DropdownMenu.Root>
            <DropdownMenu.Trigger
                class={cn(
                    'flex w-full items-center gap-2.5 rounded-fu-md border border-fu-line bg-fu-surface p-2 text-left shadow-fu-card transition-colors hover:bg-fu-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    sidebarCollapsed ? 'lg:justify-center lg:p-1.5' : 'justify-between',
                )}
                aria-label="User menu"
            >
                <div class={cn('flex min-w-0 items-center gap-2.5', sidebarCollapsed && 'lg:justify-center')}>
                    <UserAvatar name={displayUser.name} photoUrl={currentUser?.profile_photo_url} />
                    <div class={cn('min-w-0', sidebarCollapsed && 'lg:hidden')}>
                        <p class="truncate text-[13px] font-medium text-fu-ink">{displayUser.name}</p>
                        <p class="truncate text-[11px] text-fu-muted">{displayUser.email}</p>
                    </div>
                </div>
                <ChevronsUpDown class={cn('size-4 shrink-0 text-fu-faint', sidebarCollapsed && 'lg:hidden')} />
            </DropdownMenu.Trigger>

            <DropdownMenu.Content
                side={sidebarCollapsed ? 'right' : 'top'}
                align={sidebarCollapsed ? 'end' : 'start'}
                sideOffset={8}
                class="w-60 rounded-fu-md p-1.5 shadow-fu-overlay"
            >
                <div class="px-2.5 py-2">
                    <p class="truncate text-sm font-medium">{displayUser.name}</p>
                    <p class="truncate text-xs text-fu-muted">{displayUser.email}</p>
                </div>

                <DropdownMenu.Separator />
                <DropdownMenu.Label class="text-[11px] font-medium tracking-wider text-fu-faint uppercase">
                    Appearance
                </DropdownMenu.Label>
                <DropdownMenu.Item onSelect={() => setMode('light')} class="justify-between">
                    <span class="flex items-center gap-2.5">
                        <Sun class="size-4 text-fu-muted" />
                        Light mode
                    </span>
                    {#if mode.current === 'light'}<Check class="size-4 text-fu-accent" />{/if}
                </DropdownMenu.Item>
                <DropdownMenu.Item onSelect={() => setMode('dark')} class="justify-between">
                    <span class="flex items-center gap-2.5">
                        <Moon class="size-4 text-fu-muted" />
                        Dark mode
                    </span>
                    {#if mode.current === 'dark'}<Check class="size-4 text-fu-accent" />{/if}
                </DropdownMenu.Item>

                {#if currentUser}
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item
                        onSelect={() => {
                            sidebarOpen = false;
                            router.visit('/user/profile');
                        }}
                    >
                        <UserRound class="size-4 text-fu-muted" />
                        Profile
                    </DropdownMenu.Item>
                    <!-- @lgs-if api-tokens -->
                    <DropdownMenu.Item
                        onSelect={() => {
                            sidebarOpen = false;
                            router.visit('/user/api-tokens');
                        }}
                    >
                        <KeyRound class="size-4 text-fu-muted" />
                        API tokens
                    </DropdownMenu.Item>
                    <!-- @lgs-end -->
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item variant="destructive" onSelect={() => router.post('/logout')}>
                        <LogOut class="size-4" />
                        Sign out
                    </DropdownMenu.Item>
                {/if}
            </DropdownMenu.Content>
        </DropdownMenu.Root>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
        <div
            class="flex min-h-screen flex-1 flex-col bg-fu-surface lg:min-h-0 lg:rounded-fu-xl lg:border lg:border-fu-line lg:shadow-fu-card"
        >
            <header class="flex h-14 shrink-0 items-center gap-3 border-b border-fu-line px-4 sm:px-6">
                <button
                    type="button"
                    onclick={() => (sidebarOpen = true)}
                    class="-ml-1 rounded-fu-xs p-1.5 text-fu-muted hover:bg-fu-hover hover:text-fu-ink lg:hidden"
                    aria-label="Open navigation menu"
                >
                    <Menu class="size-5" />
                </button>
                <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5 text-[13px]">
                    <span class="hidden text-fu-muted sm:inline">{appName}</span>
                    <ChevronRight class="hidden size-3.5 text-fu-faint sm:inline" />
                    <span class="truncate font-medium text-fu-ink">{currentTitle}</span>
                </nav>
                <div class="ml-auto flex items-center gap-2">
                    <SearchField class="hidden w-64 md:flex" placeholder="Search" aria-label="Search" />
                    <button
                        type="button"
                        onclick={() => setMode(mode.current === 'dark' ? 'light' : 'dark')}
                        class="flex size-9 items-center justify-center rounded-fu-sm border border-fu-line-strong bg-fu-surface text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-ink"
                        aria-label="Toggle dark mode"
                    >
                        {#if mode.current === 'dark'}<Sun class="size-4" />{:else}<Moon class="size-4" />{/if}
                    </button>
                </div>
            </header>
            <main class="min-w-0 flex-1 p-4 sm:p-6">
                <div class="mx-auto max-w-7xl">{@render children()}</div>
            </main>
        </div>
    </div>
</div>

<Toaster richColors position="bottom-right" />
