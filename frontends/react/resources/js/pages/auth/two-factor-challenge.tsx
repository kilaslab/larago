import { Link } from '@inertiajs/react';
import { useState } from 'react';

import AuthLayout from '@/layouts/auth-layout';
import { TwoFactorChallengeForm } from '@/modules/two-factor/two-factor-challenge-form';

export default function TwoFactorChallenge() {
    const [recovery, setRecovery] = useState(false);

    return (
        <AuthLayout
            heading="Two-factor authentication"
            description={
                recovery
                    ? 'Enter one of your recovery codes. Each code works once.'
                    : 'Enter the 6-digit code from your authenticator app.'
            }
            footer={
                <>
                    Not you?{' '}
                    <Link href="/login" className="font-medium text-fu-accent-text hover:underline">
                        Back to sign in
                    </Link>
                </>
            }
        >
            <TwoFactorChallengeForm recovery={recovery} onToggleRecovery={() => setRecovery(!recovery)} />
        </AuthLayout>
    );
}
