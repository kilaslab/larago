import type { ComponentProps } from 'react';

import AppLayout from '@/layouts/app-layout';
import { AssistantChat } from '@/modules/assistant/assistant-chat';

export default function Index(props: ComponentProps<typeof AssistantChat>) {
    return (
        <AppLayout>
            <AssistantChat {...props} />
        </AppLayout>
    );
}
