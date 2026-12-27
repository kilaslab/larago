import { Link, router, usePage } from '@inertiajs/react';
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
} from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';

import { SearchField } from '@/components/loopo';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Toaster } from '@/components/ui/sonner';
import UserAvatar from '@/components/user-avatar';
import { setAppearance, useAppearance } from '@/hooks/use-appearance';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { getSidebarIcon } from '@/lib/sidebar-icons';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types/shared';
import type { SidebarMenu } from '@/types/sidebar-menu';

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

export default function AppLayout({ children }: { children: ReactNode }) {
    const page = usePage();
    const shared = page.props as SharedProps;
    const appName = shared.name || 'Admin Panel';
    const currentUser = shared.auth?.user ?? null;
    const navItems = shared.sidebarMenus?.length ? shared.sidebarMenus : fallbackNavItems;
    const displayUser = currentUser ?? { name: 'Workspace Admin', email: 'admin@example.com' };

    const { appearance } = useAppearance();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [openSubmenus, setOpenSubmenus] = useState<Record<number, boolean>>({});

    useFlashToast();

    const isActivePrefix = (prefix: string): boolean => prefix !== '#' && prefix !== '' && page.url.startsWith(prefix);

    let currentTitle = page.component.split('/').at(-1) ?? '';
    for (const item of navItems) {
        const child = item.children?.find((c) => isActivePrefix(c.active_prefix || c.href));
        if (child) {
            currentTitle = child.label;
            break;
        }
        if (isActivePrefix(item.active_prefix || item.href)) {
            currentTitle = item.label;
            break;
        }
    }

    // Loopo sidebar item: active surface with a hairline, muted otherwise.
    const itemClass = (active: boolean) =>
        cn(
            'group flex h-9 w-full items-center gap-2.5 rounded-fu-md border px-2.5 text-left text-[13px] font-medium transition-colors',
            sidebarCollapsed && 'lg:justify-center lg:px-0',
            active
                ? 'border-fu-line-strong bg-fu-selected text-fu-ink'
                : 'border-transparent text-fu-muted hover:bg-fu-hover hover:text-fu-body',
        );

    return (
        <>
            <div className="flex min-h-screen bg-fu-page text-fu-ink">
                {sidebarOpen && (
                    <button
                        type="button"
                        className="fixed inset-0 z-40 bg-fu-scrim backdrop-blur-xs lg:hidden"
                        aria-label="Close navigation menu"
                        onClick={() => setSidebarOpen(false)}
                    ></button>
                )}

                <aside
                    className={cn(
                        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-5 bg-fu-page p-3 transition-all duration-300 ease-out lg:sticky lg:top-0 lg:h-screen',
                        sidebarOpen ? 'translate-x-0 shadow-fu-overlay' : '-translate-x-full lg:translate-x-0',
                        sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-60',
                    )}
                >
                    <div
                        className={cn(
                            'flex items-center gap-2 px-2 pt-1',
                            sidebarCollapsed ? 'lg:justify-center lg:px-0' : 'justify-between',
                        )}
                    >
                        <Link href="/dashboard" className="flex min-w-0 items-center gap-2" title={appName}>
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-fu-sm text-fu-accent-ink shadow-fu-button [background:var(--fu-accent-grad)]">
                                <Layers className="size-[15px]" />
                            </span>
                            <span
                                className={cn(
                                    'truncate text-[15px] font-medium tracking-[-0.02em]',
                                    sidebarCollapsed && 'lg:hidden',
                                )}
                            >
                                {appName}
                            </span>
                        </Link>

                        {!sidebarCollapsed && (
                            <button
                                type="button"
                                onClick={() => setSidebarCollapsed(true)}
                                className="hidden rounded-fu-xs p-1.5 text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-body lg:inline-flex"
                                title="Collapse sidebar"
                                aria-label="Collapse sidebar"
                            >
                                <PanelLeftClose className="size-4" />
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="rounded-fu-xs p-1.5 text-fu-muted hover:bg-fu-hover lg:hidden"
                            aria-label="Close navigation menu"
                        >
                            <X className="size-5" />
                        </button>
                    </div>

                    {sidebarCollapsed && (
                        <button
                            type="button"
                            onClick={() => setSidebarCollapsed(false)}
                            className="mx-auto hidden rounded-fu-xs p-1.5 text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-body lg:inline-flex"
                            title="Expand sidebar"
                            aria-label="Expand sidebar"
                        >
                            <PanelLeftOpen className="size-4" />
                        </button>
                    )}

                    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Main">
                        <p
                            className={cn(
                                'px-2.5 pb-1 text-[11px] font-medium tracking-[0.05em] text-fu-faint uppercase',
                                sidebarCollapsed && 'lg:hidden',
                            )}
                        >
                            Workspace
                        </p>
                        {navItems.map((item) => {
                            const hasChildren = Boolean(item.children?.length);
                            const childActive =
                                item.children?.some((child) =>
                                    page.url.startsWith(child.active_prefix || child.href),
                                ) ?? false;
                            const active = childActive || isActivePrefix(item.active_prefix || item.href);
                            const isOpen = openSubmenus[item.id] ?? childActive;
                            const Icon = getSidebarIcon(item.icon);

                            if (hasChildren) {
                                return (
                                    <Fragment key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (sidebarCollapsed) {
                                                    setSidebarCollapsed(false);
                                                    setOpenSubmenus((prev) => ({ ...prev, [item.id]: true }));
                                                    return;
                                                }
                                                setOpenSubmenus((prev) => ({ ...prev, [item.id]: !isOpen }));
                                            }}
                                            title={sidebarCollapsed ? item.label : undefined}
                                            aria-expanded={isOpen}
                                            className={itemClass(active && !isOpen)}
                                        >
                                            <Icon className="size-[17px] shrink-0" />
                                            <span className={cn('flex-1 truncate', sidebarCollapsed && 'lg:hidden')}>
                                                {item.label}
                                            </span>
                                            <ChevronDown
                                                className={cn(
                                                    'size-4 shrink-0 text-fu-faint transition-transform duration-200',
                                                    sidebarCollapsed && 'lg:hidden',
                                                    !isOpen && '-rotate-90',
                                                )}
                                            />
                                        </button>
                                        {!sidebarCollapsed && isOpen && (
                                            <div className="ml-[18px] flex flex-col gap-0.5 border-l border-fu-line pl-2">
                                                {(item.children ?? []).map((child) => {
                                                    const isChildActive = isActivePrefix(
                                                        child.active_prefix || child.href,
                                                    );
                                                    const ChildIcon = getSidebarIcon(child.icon);

                                                    return (
                                                        <Link
                                                            key={child.id}
                                                            href={child.href}
                                                            onClick={() => setSidebarOpen(false)}
                                                            aria-current={isChildActive ? 'page' : undefined}
                                                            className={itemClass(isChildActive)}
                                                        >
                                                            <ChildIcon className="size-[15px] shrink-0" />
                                                            <span className="truncate">{child.label}</span>
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </Fragment>
                                );
                            }

                            return (
                                <Link
                                    key={item.id}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    title={sidebarCollapsed ? item.label : undefined}
                                    aria-current={active ? 'page' : undefined}
                                    className={itemClass(active)}
                                >
                                    <Icon className="size-[17px] shrink-0" />
                                    <span className={cn('flex-1 truncate', sidebarCollapsed && 'lg:hidden')}>
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </nav>

                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className={cn(
                                'flex w-full items-center gap-2.5 rounded-fu-md border border-fu-line bg-fu-surface p-2 text-left shadow-fu-card transition-colors hover:bg-fu-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                sidebarCollapsed ? 'lg:justify-center lg:p-1.5' : 'justify-between',
                            )}
                            aria-label="User menu"
                        >
                            <div
                                className={cn(
                                    'flex min-w-0 items-center gap-2.5',
                                    sidebarCollapsed && 'lg:justify-center',
                                )}
                            >
                                <UserAvatar name={displayUser.name} photoUrl={currentUser?.profile_photo_url} />
                                <div className={cn('min-w-0', sidebarCollapsed && 'lg:hidden')}>
                                    <p className="truncate text-[13px] font-medium text-fu-ink">{displayUser.name}</p>
                                    <p className="truncate text-[11px] text-fu-muted">{displayUser.email}</p>
                                </div>
                            </div>
                            <ChevronsUpDown
                                className={cn('size-4 shrink-0 text-fu-faint', sidebarCollapsed && 'lg:hidden')}
                            />
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                            side={sidebarCollapsed ? 'right' : 'top'}
                            align={sidebarCollapsed ? 'end' : 'start'}
                            sideOffset={8}
                            className="w-60 rounded-fu-md p-1.5 shadow-fu-overlay"
                        >
                            <div className="px-2.5 py-2">
                                <p className="truncate text-sm font-medium">{displayUser.name}</p>
                                <p className="truncate text-xs text-fu-muted">{displayUser.email}</p>
                            </div>

                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-[11px] font-medium tracking-wider text-fu-faint uppercase">
                                Appearance
                            </DropdownMenuLabel>
                            <DropdownMenuItem onSelect={() => setAppearance('light')} className="justify-between">
                                <span className="flex items-center gap-2.5">
                                    <Sun className="size-4 text-fu-muted" />
                                    Light mode
                                </span>
                                {appearance === 'light' && <Check className="size-4 text-fu-accent" />}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setAppearance('dark')} className="justify-between">
                                <span className="flex items-center gap-2.5">
                                    <Moon className="size-4 text-fu-muted" />
                                    Dark mode
                                </span>
                                {appearance === 'dark' && <Check className="size-4 text-fu-accent" />}
                            </DropdownMenuItem>

                            {currentUser && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onSelect={() => {
                                            setSidebarOpen(false);
                                            router.visit('/user/profile');
                                        }}
                                    >
                                        <UserRound className="size-4 text-fu-muted" />
                                        Profile
                                    </DropdownMenuItem>
                                    {/* @lgs-if api-tokens */}
                                    <DropdownMenuItem
                                        onSelect={() => {
                                            setSidebarOpen(false);
                                            router.visit('/user/api-tokens');
                                        }}
                                    >
                                        <KeyRound className="size-4 text-fu-muted" />
                                        API tokens
                                    </DropdownMenuItem>
                                    {/* @lgs-end */}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem variant="destructive" onSelect={() => router.post('/logout')}>
                                        <LogOut className="size-4" />
                                        Sign out
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
                    <div className="flex min-h-screen flex-1 flex-col bg-fu-surface lg:min-h-0 lg:rounded-fu-xl lg:border lg:border-fu-line lg:shadow-fu-card">
                        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-fu-line px-4 sm:px-6">
                            <button
                                type="button"
                                onClick={() => setSidebarOpen(true)}
                                className="-ml-1 rounded-fu-xs p-1.5 text-fu-muted hover:bg-fu-hover hover:text-fu-ink lg:hidden"
                                aria-label="Open navigation menu"
                            >
                                <Menu className="size-5" />
                            </button>
                            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
                                <span className="hidden text-fu-muted sm:inline">{appName}</span>
                                <ChevronRight className="hidden size-3.5 text-fu-faint sm:inline" />
                                <span className="truncate font-medium text-fu-ink">{currentTitle}</span>
                            </nav>
                            <div className="ml-auto flex items-center gap-2">
                                <SearchField className="hidden w-64 md:flex" placeholder="Search" aria-label="Search" />
                                <button
                                    type="button"
                                    onClick={() => setAppearance(appearance === 'dark' ? 'light' : 'dark')}
                                    className="flex size-9 items-center justify-center rounded-fu-sm border border-fu-line-strong bg-fu-surface text-fu-muted transition-colors hover:bg-fu-hover hover:text-fu-ink"
                                    aria-label="Toggle dark mode"
                                >
                                    {appearance === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
                                </button>
                            </div>
                        </header>
                        <main className="min-w-0 flex-1 p-4 sm:p-6">
                            <div className="mx-auto max-w-7xl">{children}</div>
                        </main>
                    </div>
                </div>
            </div>

            <Toaster richColors position="bottom-right" />
        </>
    );
}
