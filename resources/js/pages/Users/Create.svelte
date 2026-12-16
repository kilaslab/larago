<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';
    import { z } from 'zod';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';

    const schema = z.object({
        name: z.string().min(1, 'Enter a name.').max(255, 'Use 255 characters or fewer.'),
        email: z
            .string()
            .min(1, 'Enter an email address.')
            .max(255, 'Use 255 characters or fewer.')
            .pipe(z.email('Enter a valid email address.')),
        password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
    });

    const form = useZodForm(schema, { name: '', email: '', password: '' });
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6">
            <Link
                href="/users"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to users
            </Link>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div>
                <h2 class="text-lg font-semibold tracking-tight">New user account</h2>
            </div>

            <form onsubmit={form.submitTo('post', '/users')} novalidate class="mt-6 flex flex-col gap-5">
                <div class="flex flex-col gap-1.5">
                    <Label for="name">Full name</Label>
                    <Input
                        id="name"
                        name="name"
                        bind:value={form.name}
                        type="text"
                        required
                        autofocus
                        placeholder="e.g. Jane Doe"
                        aria-invalid={Boolean(form.errors.name)}
                        class="h-9"
                    />
                    {#if form.errors.name}<p class="text-xs text-destructive">{form.errors.name}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="email">Email address</Label>
                    <Input
                        id="email"
                        name="email"
                        bind:value={form.email}
                        type="email"
                        required
                        placeholder="jane@example.com"
                        aria-invalid={Boolean(form.errors.email)}
                        class="h-9"
                    />
                    {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="password">Password</Label>
                    <Input
                        id="password"
                        name="password"
                        bind:value={form.password}
                        type="password"
                        required
                        placeholder="Minimum 8 characters"
                        aria-invalid={Boolean(form.errors.password)}
                        class="h-9"
                    />
                    {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
                </div>

                <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                    <Link href="/users" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'Creating…' : 'Create user'}
                    </Button>
                </div>
            </form>
        </div>
    </div>
</AppLayout>
