import type { PaginationLink } from './user';

export interface UserAccessLevel {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    level: number;
    created_at: string;
    updated_at: string;
}

export interface SidebarMenu {
    id: number;
    parent_id: number | null;
    label: string;
    href: string;
    icon: string;
    active_prefix: string | null;
    sort_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    parent?: SidebarMenu | null;
    children?: SidebarMenu[] | null;
    user_access_levels?: UserAccessLevel[] | null;
}

export interface PaginatedSidebarMenus {
    data: SidebarMenu[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}
