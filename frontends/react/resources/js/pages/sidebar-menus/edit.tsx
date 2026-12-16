import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { EditSidebarMenuForm } from '@/modules/sidebar-menus/edit-sidebar-menu-form';

export default function Edit(props: ComponentProps<typeof EditSidebarMenuForm>) {
    return (
        <AppLayout>
            <EditSidebarMenuForm {...props} />
        </AppLayout>
    );
}
