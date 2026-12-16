<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import EditSidebarMenuForm from '@/modules/sidebar-menus/edit-sidebar-menu-form.svelte';
    import type { SidebarMenu, UserAccessLevel } from '@/types/sidebar-menu';

    let {
        menu,
        parentOptions,
        accessLevels,
    }: { menu: SidebarMenu; parentOptions: SidebarMenu[]; accessLevels: UserAccessLevel[] } = $props();
</script>

<AppLayout>
    <EditSidebarMenuForm {menu} {parentOptions} {accessLevels} />
</AppLayout>
