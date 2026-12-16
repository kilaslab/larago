import { usePage } from '@inertiajs/react';

import BrowserSessions from '@/modules/profile/browser-sessions';
import DeleteAccount from '@/modules/profile/delete-account';
import TwoFactorAuthenticationForm from '@/modules/two-factor/two-factor-settings'; // @lgs two-factor
import UpdatePassword from '@/modules/profile/update-password-form';
import UpdateProfileInformation from '@/modules/profile/update-profile-information-form';
import UpdateProfilePhoto from '@/modules/profile/update-profile-photo-form';
import AppLayout from '@/layouts/app-layout';
import type { SharedProps } from '@/types/shared';
import type { BrowserSession, User } from '@/types/user';
import type { TwoFactorState } from '@/types/user'; // @lgs two-factor

type Props = {
    sessions: BrowserSession[] | null;
    twoFactor: TwoFactorState; // @lgs two-factor
};

export default function Show(props: Props) {
    // The route needs a login, so the shared user is always there.
    const user = (usePage().props as SharedProps).auth?.user as User;

    return (
        <AppLayout>
            <div className="mx-auto flex max-w-5xl flex-col gap-10">
                <div>
                    <h1 className="text-2xl font-medium tracking-[-0.03em]">Profile</h1>
                </div>

                <UpdateProfileInformation key={`${user.name}|${user.email}`} user={user} />
                <UpdateProfilePhoto user={user} />
                <UpdatePassword />
                {/* @lgs-if two-factor */}
                <TwoFactorAuthenticationForm twoFactor={props.twoFactor} />
                {/* @lgs-end */}
                <BrowserSessions sessions={props.sessions} />
                <DeleteAccount />
            </div>
        </AppLayout>
    );
}
