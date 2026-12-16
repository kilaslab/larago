<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import UserList from '@/modules/users/user-list.svelte';
    import type { PaginatedUsers } from '@/types/user';

    let { users, filters }: { users: PaginatedUsers; filters: { search: string } } = $props();
</script>

<AppLayout>
    <UserList {users} {filters} />
</AppLayout>
