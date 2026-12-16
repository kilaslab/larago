import { Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/auth-layout';
import { ForgotPasswordForm } from '@/modules/auth/forgot-password-form';

export default function ForgotPassword() {
    return (
        <AuthLayout
            heading="Reset your password"
            description="Enter your email address and we will send you a reset link"
            footer={
                <>
                    Remember your password?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Back to sign in
                    </Link>
                </>
            }
        >
            <ForgotPasswordForm />
        </AuthLayout>
    );
}
