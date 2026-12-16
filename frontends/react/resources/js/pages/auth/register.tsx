import { Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/auth-layout';
import { RegisterForm } from '@/modules/auth/register-form';

export default function Register() {
    return (
        <AuthLayout
            heading="Create an account"
            description="Enter your details below to get started"
            footer={
                <>
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            <RegisterForm />
        </AuthLayout>
    );
}
