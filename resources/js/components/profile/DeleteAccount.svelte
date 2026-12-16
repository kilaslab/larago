<script lang="ts">
    import { Button } from '@/components/ui/button';

    import ConfirmPasswordDialog from './ConfirmPasswordDialog.svelte';
    import ProfileSection from './ProfileSection.svelte';

    let confirming = $state(false);
</script>

<ProfileSection
    title="Delete account"
    description="Remove your account, its profile photo and its API tokens for good."
    tone="danger"
>
    <p class="mb-5 text-sm text-fu-muted">
        Once your account is deleted it cannot be restored. Download anything you want to keep first.
    </p>
    <Button type="button" variant="destructive" onclick={() => (confirming = true)}>Delete account</Button>
</ProfileSection>

<ConfirmPasswordDialog
    bind:open={confirming}
    title="Delete your account?"
    description="This deletes your account and everything stored with it. Enter your password to confirm."
    action="/user"
    confirmLabel="Delete account"
    processingLabel="Deleting..."
/>
