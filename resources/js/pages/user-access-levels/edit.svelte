<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import EditAccessLevelForm from '@/modules/user-access-levels/edit-access-level-form.svelte';
    import type { UserAccessLevel } from '@/types/sidebar-menu';

    let { accessLevel }: { accessLevel: UserAccessLevel } = $props();
</script>

<AppLayout>
    <EditAccessLevelForm {accessLevel} />
</AppLayout>
