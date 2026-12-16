import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { UserDetails } from '@/modules/users/user-details';

export default function Show(props: ComponentProps<typeof UserDetails>) {
    return (
        <AppLayout>
            <UserDetails {...props} />
        </AppLayout>
    );
}
