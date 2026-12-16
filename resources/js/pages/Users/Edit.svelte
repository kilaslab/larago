<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';
    import { z } from 'zod';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';
    import type { User } from '@/types/user';

    let { user }: { user: User } = $props();

    const schema = z.object({
        name: z
            .string()
            .min(1, 'The name field is required.')
            .max(255, 'The name field must not be greater than 255 characters.'),
        email: z
            .string()
            .min(1, 'The email field is required.')
            .max(255, 'The email field must not be greater than 255 characters.')
            .pipe(z.email('The email field must be a valid email address.')),
        password: z
            .string()
            .refine((value) => value === '' || value.length >= 8, 'The password field must be at least 8 characters.'),
    });

    const form = useZodForm(schema, () => ({ name: user.name, email: user.email, password: '' }));

    // A blank password means "keep the current one", so it is left out of the request.
    function withoutBlankPassword({ password, ...data }: z.output<typeof schema>) {
        return password ? { ...data, password } : data;
    }
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6">
            <Link
                href="/users"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to Users
            </Link>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div>
                <h2 class="text-lg font-semibold tracking-tight">Edit User</h2>
                <p class="mt-1 text-sm text-muted-foreground">Update account details for {user.name}.</p>
            </div>

            <form
                onsubmit={form.submitTo('put', `/users/${user.id}`, { transform: withoutBlankPassword })}
                novalidate
                class="mt-6 flex flex-col gap-5"
            >
                <div class="flex flex-col gap-1.5">
                    <Label for="name">Full Name</Label>
                    <Input
                        id="name"
                        name="name"
                        bind:value={form.name}
                        type="text"
                        required
                        aria-invalid={Boolean(form.errors.name)}
                        class="h-9"
                    />
                    {#if form.errors.name}<p class="text-xs text-destructive">{form.errors.name}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="email">Email Address</Label>
                    <Input
                        id="email"
                        name="email"
                        bind:value={form.email}
                        type="email"
                        required
                        aria-invalid={Boolean(form.errors.email)}
                        class="h-9"
                    />
                    {#if form.errors.email}<p class="text-xs text-destructive">{form.errors.email}</p>{/if}
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="password">
                        New Password <span class="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                        id="password"
                        name="password"
                        bind:value={form.password}
                        type="password"
                        placeholder="Leave blank to keep current password"
                        aria-invalid={Boolean(form.errors.password)}
                        class="h-9"
                    />
                    {#if form.errors.password}<p class="text-xs text-destructive">{form.errors.password}</p>{/if}
                </div>

                <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                    <Link href="/users" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </form>
        </div>
    </div>
</AppLayout>
