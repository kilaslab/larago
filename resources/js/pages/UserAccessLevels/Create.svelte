<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';
    import { z } from 'zod';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { Textarea } from '@/components/ui/textarea';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';

    function toSlug(value: string): string {
        return value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    let slugEdited = $state(false);

    const schema = z.object({
        name: z
            .string()
            .trim()
            .min(1, 'The name field is required.')
            .max(255, 'The name may not be greater than 255 characters.'),
        slug: z
            .string()
            .trim()
            .min(1, 'The slug field is required.')
            .max(100, 'The slug may not be greater than 100 characters.')
            .toLowerCase(),
        level: z
            .number({ error: 'The level field must be a number.' })
            .int('The level field must be an integer.')
            .min(0, 'The level must be at least 0.'),
        description: z.string().max(500, 'The description may not be greater than 500 characters.'),
    });

    const form = useZodForm(schema, { name: '', slug: '', level: 10, description: '' });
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

            <form onsubmit={form.submitTo('post', '/user-access-levels')} novalidate class="mt-6 flex flex-col gap-5">
                <div class="grid gap-5 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <Label for="name">Name</Label>
                        <Input
                            id="name"
                            name="name"
                            type="text"
                            required
                            autofocus
                            value={form.name}
                            oninput={(e) => {
                                form.name = e.currentTarget.value;
                                if (!slugEdited) form.slug = toSlug(form.name);
                            }}
                            placeholder="e.g. Moderator"
                            aria-invalid={Boolean(form.errors.name)}
                            class="h-9"
                        />
                        {#if form.errors.name}<p class="text-xs text-destructive">{form.errors.name}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="slug">Slug</Label>
                        <Input
                            id="slug"
                            name="slug"
                            type="text"
                            required
                            value={form.slug}
                            oninput={(e) => {
                                slugEdited = true;
                                form.slug = e.currentTarget.value;
                            }}
                            placeholder="e.g. moderator"
                            aria-invalid={Boolean(form.errors.slug)}
                            class="h-9 font-mono"
                        />
                        {#if form.errors.slug}<p class="text-xs text-destructive">{form.errors.slug}</p>{/if}
                    </div>
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="level">Level</Label>
                    <Input
                        id="level"
                        name="level"
                        bind:value={form.level}
                        type="number"
                        min={0}
                        required
                        aria-invalid={Boolean(form.errors.level)}
                        class="h-9"
                    />
                    {#if form.errors.level}<p class="text-xs text-destructive">{form.errors.level}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="description">Description</Label>
                    <Textarea
                        id="description"
                        name="description"
                        bind:value={form.description}
                        rows={3}
                        placeholder="Optional description of this access level"
                        aria-invalid={Boolean(form.errors.description)}
                    />
                    {#if form.errors.description}<p class="text-xs text-destructive">{form.errors.description}</p>{/if}
                </div>

                <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                    <Link href="/user-access-levels" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'Creating...' : 'Create Access Level'}
                    </Button>
                </div>
            </form>
        </div>
    </div>
</AppLayout>
