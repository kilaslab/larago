import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { AccessLevelList } from '@/modules/user-access-levels/access-level-list';

export default function Index(props: ComponentProps<typeof AccessLevelList>) {
    return (
        <AppLayout>
            <AccessLevelList {...props} />
        </AppLayout>
    );
}
