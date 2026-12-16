import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { SidebarMenuList } from '@/modules/sidebar-menus/sidebar-menu-list';

export default function Index(props: ComponentProps<typeof SidebarMenuList>) {
    return (
        <AppLayout>
            <SidebarMenuList {...props} />
        </AppLayout>
    );
}
