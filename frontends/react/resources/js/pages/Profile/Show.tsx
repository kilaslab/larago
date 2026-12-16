import { usePage } from '@inertiajs/react';

import BrowserSessions from '@/components/profile/BrowserSessions';
import DeleteAccount from '@/components/profile/DeleteAccount';
import TwoFactorAuthenticationForm from '@/components/profile/TwoFactorAuthenticationForm'; // @lgs two-factor
import UpdatePassword from '@/components/profile/UpdatePassword';
import UpdateProfileInformation from '@/components/profile/UpdateProfileInformation';
import UpdateProfilePhoto from '@/components/profile/UpdateProfilePhoto';
import AppLayout from '@/layouts/AppLayout';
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
                    <p className="mt-1 text-sm text-fu-muted">
                        Manage your account details, password and signed-in browsers.
                    </p>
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
