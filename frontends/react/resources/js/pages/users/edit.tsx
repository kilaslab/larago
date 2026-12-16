import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { EditUserForm } from '@/modules/users/edit-user-form';

export default function Edit(props: ComponentProps<typeof EditUserForm>) {
    return (
        <AppLayout>
            <EditUserForm {...props} />
        </AppLayout>
    );
}
