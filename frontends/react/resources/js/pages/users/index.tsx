import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { UserList } from '@/modules/users/user-list';

export default function Index(props: ComponentProps<typeof UserList>) {
    return (
        <AppLayout>
            <UserList {...props} />
        </AppLayout>
    );
}
