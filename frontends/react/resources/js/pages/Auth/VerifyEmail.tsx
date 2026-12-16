import { Link } from '@inertiajs/react';

import { buttonVariants } from '@/components/ui/button';
import AuthLayout from '@/layouts/AuthLayout';
import { cn } from '@/lib/utils';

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
            <p className="text-sm text-fu-muted">
                We sent a verification link to <span className="font-medium text-fu-ink">{email}</span>. It expires in
                an hour. Didn't get it? Check your spam folder or ask for another one.
            </p>

            <Link
                href="/email/verification-notification"
                method="post"
                as="button"
                className={cn(buttonVariants(), 'mt-6 w-full')}
            >
                Send the link again
            </Link>
        </AuthLayout>
    );
}
