import { Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/auth-layout';
import { LoginForm } from '@/modules/auth/login-form';

export default function Login() {
    return (
        <AuthLayout
            heading="Welcome back"
            description="Sign in to your account to continue"
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link href="/register" className="font-medium text-fu-accent-text hover:underline">
                        Create an account
                    </Link>
                </>
            }
        >
            <LoginForm />
        </AuthLayout>
    );
}
