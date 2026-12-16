<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import CreateSidebarMenuForm from '@/modules/sidebar-menus/create-sidebar-menu-form.svelte';
    import type { SidebarMenu, UserAccessLevel } from '@/types/sidebar-menu';

    let { parentOptions, accessLevels }: { parentOptions: SidebarMenu[]; accessLevels: UserAccessLevel[] } = $props();
</script>

<AppLayout>
    <CreateSidebarMenuForm {parentOptions} {accessLevels} />
</AppLayout>
