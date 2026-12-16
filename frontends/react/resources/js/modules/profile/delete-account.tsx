import { useState } from 'react';

import { Button } from '@/components/ui/button';

import PasswordActionDialog from '@/modules/profile/password-action-dialog';
import ProfileSection from '@/components/profile-section';

export default function DeleteAccount() {
    const [confirming, setConfirming] = useState(false);

    return (
        <>
            <ProfileSection
                title="Delete account"
                description="Delete your account, photo and API tokens. This cannot be undone."
                tone="danger"
            >
                <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
                    Delete account
                </Button>
            </ProfileSection>

            <PasswordActionDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="Delete your account?"
                description="Enter your password to delete your account."
                action="/user"
                confirmLabel="Delete account"
                processingLabel="Deleting…"
            />
        </>
    );
}
