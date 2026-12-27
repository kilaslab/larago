<script lang="ts">
    import type { ComponentProps } from 'svelte';

    import AppLayout from '@/layouts/app-layout.svelte';
    import AssistantChat from '@/modules/assistant/assistant-chat.svelte';

    const props: ComponentProps<typeof AssistantChat> = $props();
</script>

<AppLayout>
    <AssistantChat {...props} />
</AppLayout>
