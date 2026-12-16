import AuthLayout from '@/layouts/auth-layout';
import { ResetLinkInvalid } from '@/modules/auth/reset-link-invalid';
import { ResetPasswordForm } from '@/modules/auth/reset-password-form';

export default function ResetPassword({ token, email, valid }: { token: string; email: string; valid: boolean }) {
    if (!valid) {
        return (
            <AuthLayout
                heading="Reset link invalid or expired"
                description="This password reset link is no longer valid"
            >
                <ResetLinkInvalid />
            </AuthLayout>
        );
    }

    return (
        <AuthLayout heading="Set a new password" description="Choose a strong password for your account">
            <ResetPasswordForm token={token} email={email} />
        </AuthLayout>
    );
}
