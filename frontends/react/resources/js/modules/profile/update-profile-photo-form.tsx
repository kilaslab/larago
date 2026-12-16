import { router } from '@inertiajs/react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';

import { Button } from '@/components/ui/button';
import UserAvatar from '@/components/user-avatar';
import type { User } from '@/types/user';

import ProfileSection from '@/components/profile-section';

export default function UpdateProfilePhoto({ user }: { user: User }) {
    const input = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState<'saving' | 'removing' | null>(null);

    // Revoke the object URL when the preview changes or the page goes away.
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    function choose(event: ChangeEvent<HTMLInputElement>) {
        const chosen = event.target.files?.[0];
        if (!chosen) return;
        setError(null);
        setFile(chosen);
        setPreview(URL.createObjectURL(chosen));
    }

    function cancel() {
        setFile(null);
        setPreview(null);
        setError(null);
        if (input.current) input.current.value = '';
    }

    function save() {
        if (!file) return;
        router.post(
            '/user/profile-photo',
            { photo: file },
            {
                preserveScroll: true,
                forceFormData: true,
                onStart: () => setBusy('saving'),
                onSuccess: () => cancel(),
                onError: (errors) => setError(errors.photo ?? null),
                onFinish: () => setBusy(null),
            },
        );
    }

    function remove() {
        router.delete('/user/profile-photo', {
            preserveScroll: true,
            onStart: () => setBusy('removing'),
            onFinish: () => setBusy(null),
        });
    }

    return (
        <ProfileSection title="Profile photo" description="A JPEG, PNG, GIF or WebP image of at most 1 MB.">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <UserAvatar name={user.name} photoUrl={preview ?? user.profile_photo_url} className="size-20 text-lg" />

                <div className="flex flex-col gap-2">
                    <input
                        ref={input}
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        className="sr-only"
                        id="profile-photo"
                        onChange={choose}
                    />
                    <div className="flex flex-wrap gap-2">
                        {preview ? (
                            <>
                                <Button type="button" onClick={save} disabled={busy !== null}>
                                    {busy === 'saving' ? 'Uploading…' : 'Save photo'}
                                </Button>
                                <Button type="button" variant="outline" onClick={cancel} disabled={busy !== null}>
                                    Cancel
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button type="button" variant="outline" onClick={() => input.current?.click()}>
                                    {user.profile_photo_url ? 'Choose a new photo' : 'Choose a photo'}
                                </Button>
                                {user.profile_photo_url && (
                                    <Button type="button" variant="ghost" onClick={remove} disabled={busy !== null}>
                                        {busy === 'removing' ? 'Removing…' : 'Remove photo'}
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                    {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
            </div>
        </ProfileSection>
    );
}
