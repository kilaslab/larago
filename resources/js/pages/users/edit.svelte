<script lang="ts">
    import AppLayout from '@/layouts/app-layout.svelte';
    import EditUserForm from '@/modules/users/edit-user-form.svelte';
    import type { User } from '@/types/user';

    let { user }: { user: User } = $props();
</script>

<AppLayout>
    <EditUserForm {user} />
</AppLayout>
