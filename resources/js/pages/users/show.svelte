<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import UserDetails from '@/modules/users/user-details.svelte';
    import type { User } from '@/types/user';

    let { user }: { user: User } = $props();
</script>

<AppLayout>
    <UserDetails {user} />
</AppLayout>
