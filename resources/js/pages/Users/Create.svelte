<script lang="ts">
    import { Form, Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import AppLayout from '@/layouts/AppLayout.svelte';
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
                <h2 class="text-lg font-semibold tracking-tight">New User Account</h2>
                <p class="mt-1 text-sm text-muted-foreground">Fill in the details below to create a new user.</p>
            </div>

            <Form action="/users" method="post" class="mt-6 flex flex-col gap-5">
                {#snippet children({ errors, processing })}
                    <div class="flex flex-col gap-1.5">
                        <Label for="name">Full Name</Label>
                        <Input
                            id="name"
                            name="name"
                            type="text"
                            required
                            autofocus
                            placeholder="e.g. Jane Doe"
                            aria-invalid={Boolean(errors.name)}
                            class="h-9"
                        />
                        {#if errors.name}<p class="text-xs text-destructive">{errors.name}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="email">Email Address</Label>
                        <Input
                            id="email"
                            name="email"
                            type="email"
                            required
                            placeholder="jane@example.com"
                            aria-invalid={Boolean(errors.email)}
                            class="h-9"
                        />
                        {#if errors.email}<p class="text-xs text-destructive">{errors.email}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="password">Password</Label>
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            required
                            minlength={8}
                            placeholder="Minimum 8 characters"
                            aria-invalid={Boolean(errors.password)}
                            class="h-9"
                        />
                        {#if errors.password}<p class="text-xs text-destructive">{errors.password}</p>{/if}
                    </div>

                    <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                        <Link href="/users" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Creating...' : 'Create User'}
                        </Button>
                    </div>
                {/snippet}
            </Form>
        </div>
    </div>
</AppLayout>
