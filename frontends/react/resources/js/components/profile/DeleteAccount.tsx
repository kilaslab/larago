import { useState } from 'react';

import { Button } from '@/components/ui/button';

import ConfirmPasswordDialog from './ConfirmPasswordDialog';
import ProfileSection from './ProfileSection';

export default function DeleteAccount() {
    const [confirming, setConfirming] = useState(false);

    return (
        <>
            <ProfileSection
                title="Delete account"
                description="Remove your account, its profile photo and its API tokens for good."
                tone="danger"
            >
                <p className="mb-5 text-sm text-fu-muted">
                    Once your account is deleted it cannot be restored. Download anything you want to keep first.
                </p>
                <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
                    Delete account
                </Button>
            </ProfileSection>

            <ConfirmPasswordDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="Delete your account?"
                description="This deletes your account and everything stored with it. Enter your password to confirm."
                action="/user"
                confirmLabel="Delete account"
                processingLabel="Deleting..."
            />
        </>
    );
}
