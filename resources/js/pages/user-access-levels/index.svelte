<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import AccessLevelList from '@/modules/user-access-levels/access-level-list.svelte';
    import type { UserAccessLevel } from '@/types/sidebar-menu';

    let { accessLevels }: { accessLevels: UserAccessLevel[] } = $props();
</script>

<AppLayout>
    <AccessLevelList {accessLevels} />
</AppLayout>
