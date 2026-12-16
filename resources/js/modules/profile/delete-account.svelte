<script lang="ts">
    import { Button } from '@/components/ui/button';

    import ConfirmPasswordDialog from '@/components/confirm-password-dialog.svelte';
    import ProfileSection from '@/components/profile-section.svelte';

    let confirming = $state(false);
</script>

<ProfileSection
    title="Delete account"
    description="Delete your account, photo and API tokens. This cannot be undone."
    tone="danger"
>
    <Button type="button" variant="destructive" onclick={() => (confirming = true)}>Delete account</Button>
</ProfileSection>

<ConfirmPasswordDialog
    bind:open={confirming}
    title="Delete your account?"
    description="Enter your password to delete your account."
    action="/user"
    confirmLabel="Delete account"
    processingLabel="Deleting…"
/>
