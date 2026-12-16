import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { CreateSidebarMenuForm } from '@/modules/sidebar-menus/create-sidebar-menu-form';

export default function Create(props: ComponentProps<typeof CreateSidebarMenuForm>) {
    return (
        <AppLayout>
            <CreateSidebarMenuForm {...props} />
        </AppLayout>
    );
}
