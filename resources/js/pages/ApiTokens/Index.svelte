<script lang="ts">
    import { page, router, useForm } from '@inertiajs/svelte';

    import ProfileSection from '@/components/profile/ProfileSection.svelte';
    import { Badge } from '@/components/ui/badge';
    import { Button } from '@/components/ui/button';
    import { Checkbox } from '@/components/ui/checkbox';
    import * as Dialog from '@/components/ui/dialog';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import type { ApiToken } from '@/types/user';

    type Props = {
        tokens: ApiToken[];
        abilities: string[];
        defaultAbilities: string[];
    };
    const props: Props = $props();

    // A fresh copy each time, so ticking boxes never changes the prop.
    function defaultAbilities() {
        return [...props.defaultAbilities];
    }

    const form = useForm({ name: '', abilities: defaultAbilities() });

    // The server keeps only a hash, so the plain token shows once, right
    // after it is made.
    const plainToken = $derived(typeof page.flash?.token === 'string' ? page.flash.token : null);
    let showToken = $state(false);
    let copied = $state(false);
    $effect(() => {
        if (plainToken) {
            showToken = true;
            copied = false;
        }
    });

    let editing = $state<ApiToken | null>(null);
    let editAbilities = $state<string[]>([]);
    let saving = $state(false);
    let deleting = $state<ApiToken | null>(null);
    let removing = $state(false);

    function toggle(list: string[], ability: string, checked: boolean) {
        const others = list.filter((item) => item !== ability);
        return checked ? [...others, ability] : others;
    }

    function fullAccess(token: ApiToken) {
        return (token.abilities ?? []).includes('*');
    }

    function create(event: SubmitEvent) {
        event.preventDefault();
        form.post('/user/api-tokens', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('name');
                form.abilities = defaultAbilities();
            },
        });
    }

    function startEditing(token: ApiToken) {
        editing = token;
        editAbilities = fullAccess(token) ? [...props.abilities] : [...(token.abilities ?? [])];
    }

    function saveAbilities() {
        if (!editing) return;
        router.put(
            `/user/api-tokens/${editing.id}`,
            { abilities: editAbilities },
            {
                preserveScroll: true,
                onStart: () => (saving = true),
                onFinish: () => (saving = false),
                onSuccess: () => (editing = null),
            },
        );
    }

    function destroy() {
        if (!deleting) return;
        router.delete(`/user/api-tokens/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => (removing = true),
            onFinish: () => (removing = false),
            onSuccess: () => (deleting = null),
        });
    }

    async function copy() {
        if (!plainToken) return;
        await navigator.clipboard.writeText(plainToken);
        copied = true;
    }

    function lastUsed(token: ApiToken) {
        return token.last_used_at ? `Last used ${new Date(token.last_used_at).toLocaleString()}` : 'Never used';
    }
</script>

<AppLayout>
    <div class="mx-auto flex max-w-5xl flex-col gap-10">
        <div>
            <h1 class="text-2xl font-medium tracking-[-0.03em]">API tokens</h1>
            <p class="mt-1 text-sm text-fu-muted">
                Let scripts and other apps use the API as you, with only the permissions you give them.
            </p>
        </div>

        <ProfileSection
            title="Create API token"
            description="Name the token after what will use it, and tick only what it needs."
        >
            <form onsubmit={create} class="flex flex-col gap-5">
                <div class="flex flex-col gap-1.5">
                    <Label for="token-name">Name</Label>
                    <Input
                        id="token-name"
                        required
                        maxlength={255}
                        placeholder="e.g. Deploy script"
                        bind:value={form.name}
                        aria-invalid={Boolean(form.errors.name)}
                        class="h-9"
                    />
                    {#if form.errors.name}<p class="text-xs text-destructive">{form.errors.name}</p>{/if}
                </div>

                <fieldset class="flex flex-col gap-2">
                    <legend class="mb-2 text-sm font-medium">Permissions</legend>
                    <div class="grid gap-2 sm:grid-cols-2">
                        {#each props.abilities as ability (ability)}
                            <Label class="cursor-pointer gap-2.5 font-normal">
                                <Checkbox
                                    checked={form.abilities.includes(ability)}
                                    onCheckedChange={(checked) =>
                                        (form.abilities = toggle(form.abilities, ability, checked))}
                                />
                                {ability}
                            </Label>
                        {/each}
                    </div>
                </fieldset>

                <div class="flex justify-end border-t border-border pt-5">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'Creating...' : 'Create token'}
                    </Button>
                </div>
            </form>
        </ProfileSection>

        {#if props.tokens.length > 0}
            <ProfileSection
                title="Manage API tokens"
                description="Delete a token you no longer use. Apps using it stop working at once."
            >
                <ul class="flex flex-col divide-y divide-border">
                    {#each props.tokens as token (token.id)}
                        <li class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                            <div class="min-w-0">
                                <p class="truncate text-sm font-medium">{token.name}</p>
                                <p class="text-xs text-muted-foreground">{lastUsed(token)}</p>
                            </div>
                            <div class="flex items-center gap-2">
                                {#if fullAccess(token)}<Badge variant="secondary">Full access</Badge>{/if}
                                <Button variant="ghost" size="sm" onclick={() => startEditing(token)}>
                                    Permissions
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    class="text-destructive"
                                    onclick={() => (deleting = token)}
                                >
                                    Delete
                                </Button>
                            </div>
                        </li>
                    {/each}
                </ul>
            </ProfileSection>
        {/if}
    </div>
</AppLayout>

<Dialog.Root bind:open={showToken}>
    <Dialog.Content class="sm:max-w-lg">
        <Dialog.Header>
            <Dialog.Title>Your new API token</Dialog.Title>
            <Dialog.Description>
                Copy it now and keep it somewhere safe. You won't be able to see it again.
            </Dialog.Description>
        </Dialog.Header>
        <code class="rounded-md bg-muted px-3 py-2 font-mono text-sm break-all">{plainToken}</code>
        <Dialog.Footer>
            <Button variant="outline" onclick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
            <Button onclick={() => (showToken = false)}>Done</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>

<Dialog.Root
    open={editing !== null}
    onOpenChange={(next) => {
        if (!next && !saving) editing = null;
    }}
>
    <Dialog.Content class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>Token permissions</Dialog.Title>
            <Dialog.Description>Choose what {editing?.name} can do.</Dialog.Description>
        </Dialog.Header>
        <div class="grid gap-2 sm:grid-cols-2">
            {#each props.abilities as ability (ability)}
                <Label class="cursor-pointer gap-2.5 font-normal">
                    <Checkbox
                        checked={editAbilities.includes(ability)}
                        onCheckedChange={(checked) => (editAbilities = toggle(editAbilities, ability, checked))}
                    />
                    {ability}
                </Label>
            {/each}
        </div>
        <Dialog.Footer>
            <Button variant="outline" onclick={() => (editing = null)} disabled={saving}>Cancel</Button>
            <Button onclick={saveAbilities} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>

<Dialog.Root
    open={deleting !== null}
    onOpenChange={(next) => {
        if (!next && !removing) deleting = null;
    }}
>
    <Dialog.Content showCloseButton={false} class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>Delete API token?</Dialog.Title>
            <Dialog.Description>
                Anything using {deleting?.name} will be signed out of the API straight away.
            </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button variant="outline" onclick={() => (deleting = null)} disabled={removing}>Cancel</Button>
            <Button variant="destructive" onclick={destroy} disabled={removing}>
                {removing ? 'Deleting...' : 'Delete'}
            </Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
