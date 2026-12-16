import { Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/auth-layout';
import { VerifyEmailNotice } from '@/modules/email-verification/verify-email-notice';

export default function VerifyEmail({ email }: { email: string }) {
    return (
        <AuthLayout
            heading="Verify your email"
            description="Open the link we sent you to finish setting up your account"
            footer={
                <>
                    Wrong address?{' '}
                    <Link href="/user/profile" className="font-medium text-fu-accent-text hover:underline">
                        Change it
                    </Link>{' '}
                    or{' '}
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="font-medium text-fu-accent-text hover:underline"
                    >
                        sign out
                    </Link>
                </>
            }
        >
            <VerifyEmailNotice email={email} />
        </AuthLayout>
    );
}
