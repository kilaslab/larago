import {
    ChartColumn,
    Bell,
    Circle,
    FileText,
    Folder,
    KeyRound,
    LayoutDashboard,
    type LucideIcon,
    Menu,
    Settings,
    ShieldCheck,
    Sparkles, // @lgs ai
    Users,
} from '@lucide/svelte';

export interface SidebarIconOption {
    value: string;
    label: string;
    icon: LucideIcon;
}

export const SIDEBAR_ICON_OPTIONS: SidebarIconOption[] = [
    { value: 'layout-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { value: 'users', label: 'Users', icon: Users },
    { value: 'menu', label: 'Menu', icon: Menu },
    { value: 'settings', label: 'Settings', icon: Settings },
    { value: 'shield-check', label: 'Shield', icon: ShieldCheck },
    { value: 'key-round', label: 'Key', icon: KeyRound },
    { value: 'folder', label: 'Folder', icon: Folder },
    { value: 'file-text', label: 'Document', icon: FileText },
    { value: 'bar-chart-3', label: 'Analytics', icon: ChartColumn },
    { value: 'bell', label: 'Notifications', icon: Bell },
    { value: 'sparkles', label: 'Sparkles', icon: Sparkles }, // @lgs ai
    { value: 'circle', label: 'Circle', icon: Circle },
];

const iconMap: Record<string, LucideIcon> = Object.fromEntries(
    SIDEBAR_ICON_OPTIONS.map((option) => [option.value, option.icon]),
);

export function getSidebarIcon(name?: string | null): LucideIcon {
    if (!name) return Circle;
    return iconMap[name] ?? Circle;
}
