import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { EditAccessLevelForm } from '@/modules/user-access-levels/edit-access-level-form';

export default function Edit(props: ComponentProps<typeof EditAccessLevelForm>) {
    return (
        <AppLayout>
            <EditAccessLevelForm {...props} />
        </AppLayout>
    );
}
