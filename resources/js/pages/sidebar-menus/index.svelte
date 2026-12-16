<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import SidebarMenuList from '@/modules/sidebar-menus/sidebar-menu-list.svelte';
    import type { SidebarMenu } from '@/types/sidebar-menu';

    let { menus, filters }: { menus: SidebarMenu[]; filters: { search: string } } = $props();
</script>

<AppLayout>
    <SidebarMenuList {menus} {filters} />
</AppLayout>
