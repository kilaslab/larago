import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { ApiTokenManager } from '@/modules/api-tokens/api-token-manager';

export default function Index(props: ComponentProps<typeof ApiTokenManager>) {
    return (
        <AppLayout>
            <ApiTokenManager {...props} />
        </AppLayout>
    );
}
