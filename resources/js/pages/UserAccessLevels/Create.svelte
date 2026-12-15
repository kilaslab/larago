<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { Textarea } from '@/components/ui/textarea';
    import AppLayout from '@/layouts/AppLayout.svelte';

    function toSlug(value: string): string {
        return value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    let name = $state('');
    let slug = $state('');
    let slugEdited = $state(false);
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6">
            <Link
                href="/user-access-levels"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to User Access Levels
            </Link>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div>
                <h2 class="text-lg font-semibold tracking-tight">New Access Level</h2>
                <p class="mt-1 text-sm text-muted-foreground">
                    Define a new role access level for users and sidebar menu permissions.
                </p>
            </div>

            <Form action="/user-access-levels" method="post" class="mt-6 flex flex-col gap-5">
                {#snippet children({ errors, processing })}
                    <div class="grid gap-5 sm:grid-cols-2">
                        <div class="flex flex-col gap-1.5">
                            <Label for="name">Name</Label>
                            <Input
                                id="name"
                                name="name"
                                type="text"
                                required
                                autofocus
                                value={name}
                                oninput={(e) => {
                                    name = e.currentTarget.value;
                                    if (!slugEdited) slug = toSlug(name);
                                }}
                                placeholder="e.g. Moderator"
                                aria-invalid={Boolean(errors.name)}
                                class="h-9"
                            />
                            {#if errors.name}<p class="text-xs text-destructive">{errors.name}</p>{/if}
                        </div>

                        <div class="flex flex-col gap-1.5">
                            <Label for="slug">Slug</Label>
                            <Input
                                id="slug"
                                name="slug"
                                type="text"
                                required
                                value={slug}
                                oninput={(e) => {
                                    slugEdited = true;
                                    slug = e.currentTarget.value;
                                }}
                                placeholder="e.g. moderator"
                                aria-invalid={Boolean(errors.slug)}
                                class="h-9 font-mono"
                            />
                            {#if errors.slug}<p class="text-xs text-destructive">{errors.slug}</p>{/if}
                        </div>
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="level">Level</Label>
                        <Input
                            id="level"
                            name="level"
                            type="number"
                            min={0}
                            value={10}
                            required
                            aria-invalid={Boolean(errors.level)}
                            class="h-9"
                        />
                        {#if errors.level}<p class="text-xs text-destructive">{errors.level}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="description">Description</Label>
                        <Textarea
                            id="description"
                            name="description"
                            rows={3}
                            placeholder="Optional description of this access level"
                            aria-invalid={Boolean(errors.description)}
                        />
                        {#if errors.description}<p class="text-xs text-destructive">{errors.description}</p>{/if}
                    </div>

                    <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                        <Link href="/user-access-levels" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Creating...' : 'Create Access Level'}
                        </Button>
                    </div>
                {/snippet}
            </Form>
        </div>
    </div>
</AppLayout>
