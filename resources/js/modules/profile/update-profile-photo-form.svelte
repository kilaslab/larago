<script lang="ts">
    import { router, useForm } from '@inertiajs/svelte';

    import UserAvatar from '@/components/user-avatar.svelte';
    import { Button } from '@/components/ui/button';
    import type { User } from '@/types/user';

    import ProfileSection from '@/components/profile-section.svelte';

    let { user }: { user: User } = $props();

    const form = useForm({ photo: null as File | null });
    let input = $state<HTMLInputElement | null>(null);
    let preview = $state<string | null>(null);
    let removing = $state(false);

    // Revoke the object URL when the preview changes or the page goes away.
    $effect(() => {
        const url = preview;
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    });

    function choose(event: Event) {
        const file = (event.currentTarget as HTMLInputElement).files?.[0];
        if (!file) return;
        form.clearErrors();
        form.photo = file;
        preview = URL.createObjectURL(file);
    }

    function cancel() {
        form.reset();
        form.clearErrors();
        preview = null;
        if (input) input.value = '';
    }

    function save() {
        form.post('/user/profile-photo', {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => cancel(),
        });
    }

    function remove() {
        router.delete('/user/profile-photo', {
            preserveScroll: true,
            onStart: () => (removing = true),
            onFinish: () => (removing = false),
        });
    }
</script>

<ProfileSection title="Profile photo" description="A JPEG, PNG, GIF or WebP image of at most 1 MB.">
    <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
        <UserAvatar name={user.name} photoUrl={preview ?? user.profile_photo_url} class="size-20 text-lg" />

        <div class="flex flex-col gap-2">
            <input
                bind:this={input}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                class="sr-only"
                id="profile-photo"
                onchange={choose}
            />
            <div class="flex flex-wrap gap-2">
                {#if preview}
                    <Button type="button" onclick={save} disabled={form.processing}>
                        {form.processing ? 'Uploading…' : 'Save photo'}
                    </Button>
                    <Button type="button" variant="outline" onclick={cancel} disabled={form.processing}>Cancel</Button>
                {:else}
                    <Button type="button" variant="outline" onclick={() => input?.click()}>
                        {user.profile_photo_url ? 'Choose a new photo' : 'Choose a photo'}
                    </Button>
                    {#if user.profile_photo_url}
                        <Button type="button" variant="ghost" onclick={remove} disabled={removing}>
                            {removing ? 'Removing…' : 'Remove photo'}
                        </Button>
                    {/if}
                {/if}
            </div>
            {#if form.errors.photo}<p class="text-xs text-destructive">{form.errors.photo}</p>{/if}
        </div>
    </div>
</ProfileSection>
