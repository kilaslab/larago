<script lang="ts">
    import { page } from '@inertiajs/svelte';

    import BrowserSessions from '@/components/profile/BrowserSessions.svelte';
    import DeleteAccount from '@/components/profile/DeleteAccount.svelte';
    import UpdatePassword from '@/components/profile/UpdatePassword.svelte';
    import UpdateProfileInformation from '@/components/profile/UpdateProfileInformation.svelte';
    import UpdateProfilePhoto from '@/components/profile/UpdateProfilePhoto.svelte';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import type { SharedProps } from '@/types/shared';
    import type { BrowserSession, User } from '@/types/user';

    let { sessions }: { sessions: BrowserSession[] | null } = $props();

    // The route needs a login, so the shared user is always there.
    const user = $derived((page.props as SharedProps).auth?.user as User);
</script>

<AppLayout>
    <div class="mx-auto flex max-w-5xl flex-col gap-10">
        <div>
            <h1 class="text-2xl font-medium tracking-[-0.03em]">Profile</h1>
            <p class="mt-1 text-sm text-fu-muted">Manage your account details, password and signed-in browsers.</p>
        </div>

        <UpdateProfileInformation {user} />
        <UpdateProfilePhoto {user} />
        <UpdatePassword />
        <BrowserSessions {sessions} />
        <DeleteAccount />
    </div>
</AppLayout>
