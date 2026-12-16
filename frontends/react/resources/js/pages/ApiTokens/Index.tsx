import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import ProfileSection from '@/components/profile/ProfileSection';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';
import type { ApiToken } from '@/types/user';

type Props = {
    tokens: ApiToken[];
    abilities: string[];
    defaultAbilities: string[];
};

const schema = z.object({
    name: z.string().trim().min(1, 'Enter a name.').max(255),
    abilities: z.array(z.string()).min(1, 'Pick at least one permission.'),
});

function toggle(list: string[], ability: string, checked: boolean) {
    const others = list.filter((item) => item !== ability);
    return checked ? [...others, ability] : others;
}

function fullAccess(token: ApiToken) {
    return (token.abilities ?? []).includes('*');
}

function lastUsed(token: ApiToken) {
    return token.last_used_at ? `Last used ${new Date(token.last_used_at).toLocaleString()}` : 'Never used';
}

function AbilityChecks({
    abilities,
    value,
    onChange,
}: {
    abilities: string[];
    value: string[];
    onChange: (next: string[]) => void;
}) {
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            {abilities.map((ability) => (
                <Label key={ability} className="cursor-pointer gap-2.5 font-normal">
                    <Checkbox
                        checked={value.includes(ability)}
                        onCheckedChange={(checked) => onChange(toggle(value, ability, checked === true))}
                    />
                    {ability}
                </Label>
            ))}
        </div>
    );
}

export default function Index(props: Props) {
    const flash = usePage().flash as Record<string, unknown> | undefined;
    // The server keeps only a hash, so the plain token shows once, right
    // after it is made.
    const plainToken = typeof flash?.token === 'string' ? flash.token : null;
    const [shownToken, setShownToken] = useState<string | null>(null);
    const [seenToken, setSeenToken] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    // Open the dialog when a new token arrives in the flash.
    if (plainToken && plainToken !== seenToken) {
        setSeenToken(plainToken);
        setShownToken(plainToken);
        setCopied(false);
    }

    const form = useZodForm(schema, { defaultValues: { name: '', abilities: props.defaultAbilities } });
    const { errors, isSubmitting } = form.formState;

    const [editing, setEditing] = useState<ApiToken | null>(null);
    const [editAbilities, setEditAbilities] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState<ApiToken | null>(null);
    const [removing, setRemoving] = useState(false);

    function startEditing(token: ApiToken) {
        setEditing(token);
        setEditAbilities(fullAccess(token) ? [...props.abilities] : [...(token.abilities ?? [])]);
    }

    function saveAbilities() {
        if (!editing) return;
        router.put(
            `/user/api-tokens/${editing.id}`,
            { abilities: editAbilities },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
                onSuccess: () => setEditing(null),
            },
        );
    }

    function destroy() {
        if (!deleting) return;
        router.delete(`/user/api-tokens/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setRemoving(true),
            onFinish: () => setRemoving(false),
            onSuccess: () => setDeleting(null),
        });
    }

    async function copy() {
        if (!shownToken) return;
        try {
            await navigator.clipboard.writeText(shownToken);
            setCopied(true);
        } catch {
            toast.error('Copy failed. Select the token and copy it.');
        }
    }

    return (
        <AppLayout>
            <div className="mx-auto flex max-w-5xl flex-col gap-10">
                <div>
                    <h1 className="text-2xl font-medium tracking-[-0.03em]">API tokens</h1>
                </div>

                <ProfileSection
                    title="Create API token"
                    description="Name the token after what will use it, and tick only what it needs."
                >
                    <form
                        onSubmit={form.handleSubmit(
                            submitTo(form, 'post', '/user/api-tokens', {
                                onSuccess: () => form.reset({ name: '', abilities: props.defaultAbilities }),
                            }),
                        )}
                        noValidate
                        className="flex flex-col gap-5"
                    >
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="token-name">Name</Label>
                            <Input
                                id="token-name"
                                required
                                maxLength={255}
                                placeholder="e.g. Deploy script"
                                aria-invalid={Boolean(errors.name)}
                                className="h-9"
                                {...form.register('name')}
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                        </div>

                        <fieldset className="flex flex-col gap-2">
                            <legend className="mb-2 text-sm font-medium">Permissions</legend>
                            <Controller
                                control={form.control}
                                name="abilities"
                                render={({ field }) => (
                                    <AbilityChecks
                                        abilities={props.abilities}
                                        value={field.value}
                                        onChange={field.onChange}
                                    />
                                )}
                            />
                            {errors.abilities && <p className="text-xs text-destructive">{errors.abilities.message}</p>}
                        </fieldset>

                        <div className="flex justify-end border-t border-border pt-5">
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Creating…' : 'Create token'}
                            </Button>
                        </div>
                    </form>
                </ProfileSection>

                {props.tokens.length > 0 && (
                    <ProfileSection
                        title="Manage API tokens"
                        description="Delete a token you no longer use. Apps using it stop working at once."
                    >
                        <ul className="flex flex-col divide-y divide-border">
                            {props.tokens.map((token) => (
                                <li
                                    key={token.id}
                                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{token.name}</p>
                                        <p className="text-xs text-muted-foreground">{lastUsed(token)}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {fullAccess(token) && <Badge variant="secondary">Full access</Badge>}
                                        <Button variant="ghost" size="sm" onClick={() => startEditing(token)}>
                                            Permissions
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-destructive"
                                            onClick={() => setDeleting(token)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </ProfileSection>
                )}
            </div>

            <Dialog open={shownToken !== null} onOpenChange={(open) => !open && setShownToken(null)}>
                <DialogContent
                    showCloseButton={false}
                    className="sm:max-w-lg"
                    onInteractOutside={(event) => event.preventDefault()}
                    onEscapeKeyDown={(event) => event.preventDefault()}
                >
                    <DialogHeader>
                        <DialogTitle>Your new API token</DialogTitle>
                        <DialogDescription>
                            Copy it now and keep it somewhere safe. You won&apos;t be able to see it again.
                        </DialogDescription>
                    </DialogHeader>
                    <code className="rounded-md bg-muted px-3 py-2 font-mono text-sm break-all">{shownToken}</code>
                    <DialogFooter>
                        <Button variant="outline" onClick={copy}>
                            {copied ? 'Copied' : 'Copy'}
                        </Button>
                        <Button onClick={() => setShownToken(null)}>Done</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={editing !== null} onOpenChange={(open) => !open && !saving && setEditing(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Token permissions</DialogTitle>
                        <DialogDescription>Choose what {editing?.name} can do.</DialogDescription>
                    </DialogHeader>
                    <AbilityChecks abilities={props.abilities} value={editAbilities} onChange={setEditAbilities} />
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
                            Cancel
                        </Button>
                        <Button onClick={saveAbilities} disabled={saving}>
                            {saving ? 'Saving…' : 'Save'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={deleting !== null} onOpenChange={(open) => !open && !removing && setDeleting(null)}>
                <DialogContent showCloseButton={false} className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete API token?</DialogTitle>
                        <DialogDescription>
                            Apps that use &quot;{deleting?.name}&quot; stop working at once.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleting(null)} disabled={removing}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={destroy} disabled={removing}>
                            {removing ? 'Deleting…' : 'Delete'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
