import type { SidebarMenu } from './sidebar-menu';
import type { User } from './user';

export interface SharedProps {
    name?: string;
    status?: string | null;
    auth?: { user: User | null };
    sidebarMenus?: SidebarMenu[];
}
