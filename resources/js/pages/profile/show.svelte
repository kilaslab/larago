<script lang="ts">
    import { page } from '@inertiajs/svelte';

    import BrowserSessions from '@/modules/profile/browser-sessions.svelte';
    import DeleteAccount from '@/modules/profile/delete-account.svelte';
    import TwoFactorAuthenticationForm from '@/modules/two-factor/two-factor-settings.svelte'; // @lgs two-factor
    import UpdatePassword from '@/modules/profile/update-password-form.svelte';
    import UpdateProfileInformation from '@/modules/profile/update-profile-information-form.svelte';
    import UpdateProfilePhoto from '@/modules/profile/update-profile-photo-form.svelte';
    import AppLayout from '@/layouts/app-layout.svelte';
    import type { SharedProps } from '@/types/shared';
    import type { BrowserSession, User } from '@/types/user';
    import type { TwoFactorState } from '@/types/user'; // @lgs two-factor

    type Props = {
        sessions: BrowserSession[] | null;
        twoFactor: TwoFactorState; // @lgs two-factor
    };
    const props: Props = $props();

    // The route needs a login, so the shared user is always there.
    const user = $derived((page.props as SharedProps).auth?.user as User);
</script>

<AppLayout>
    <div class="mx-auto flex max-w-5xl flex-col gap-10">
        <div>
            <h1 class="text-2xl font-medium tracking-[-0.03em]">Profile</h1>
        </div>

        <UpdateProfileInformation {user} />
        <UpdateProfilePhoto {user} />
        <UpdatePassword />
        <!-- @lgs-if two-factor -->
        <TwoFactorAuthenticationForm twoFactor={props.twoFactor} />
        <!-- @lgs-end -->
        <BrowserSessions sessions={props.sessions} />
        <DeleteAccount />
    </div>
</AppLayout>
