<script lang="ts">
    import { Link } from '@inertiajs/svelte';
    import { ArrowLeft } from '@lucide/svelte';
    import { z } from 'zod';

    import { Button, buttonVariants } from '@/components/ui/button';
    import { Checkbox } from '@/components/ui/checkbox';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import * as Select from '@/components/ui/select';
    import AppLayout from '@/layouts/AppLayout.svelte';
    import { useZodForm } from '@/lib/form.svelte';
    import { SIDEBAR_ICON_OPTIONS } from '@/lib/sidebar-icons';
    import { cn } from '@/lib/utils';
    import type { SidebarMenu, UserAccessLevel } from '@/types/sidebar-menu';

    const NO_PARENT = 'none';

    let { parentOptions, accessLevels }: { parentOptions: SidebarMenu[]; accessLevels: UserAccessLevel[] } = $props();

    const schema = z.object({
        parent_id: z.number().int().nullable(),
        label: z
            .string()
            .trim()
            .min(1, 'The label field is required.')
            .max(255, 'The label may not be greater than 255 characters.'),
        href: z
            .string()
            .trim()
            .min(1, 'The href field is required.')
            .max(255, 'The href may not be greater than 255 characters.'),
        icon: z
            .string()
            .trim()
            .min(1, 'The icon field is required.')
            .max(100, 'The icon may not be greater than 100 characters.'),
        active_prefix: z.string().max(255, 'The active prefix may not be greater than 255 characters.'),
        sort_order: z.number().int().min(0, 'The sort order must be at least 0.'),
        is_active: z.boolean(),
        access_level_ids: z.array(z.number().int()),
    });

    const form = useZodForm(schema, {
        parent_id: null as number | null,
        label: '',
        href: '',
        icon: 'layout-dashboard',
        active_prefix: '',
        sort_order: 0,
        is_active: true,
        access_level_ids: [] as number[],
    });

    const parentValue = $derived(form.parent_id === null ? NO_PARENT : String(form.parent_id));
    const parentLabel = $derived(
        parentOptions.find((option) => option.id === form.parent_id)?.label ?? 'None (Top-level menu)',
    );

    function setAccessLevel(id: number, checked: boolean) {
        const others = form.access_level_ids.filter((item) => item !== id);
        form.access_level_ids = checked ? [...others, id] : others;
    }
</script>

<AppLayout>
    <div class="mx-auto max-w-2xl">
        <div class="mb-6">
            <Link
                href="/sidebar-menus"
                class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft class="size-4" />
                Back to Sidebar Menus
            </Link>
        </div>

        <div class="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div>
                <h2 class="text-lg font-semibold tracking-tight">New Sidebar Menu</h2>
                <p class="mt-1 text-sm text-muted-foreground">
                    Add a navigation item and choose which user access levels can view it.
                </p>
            </div>

            <form onsubmit={form.submitTo('post', '/sidebar-menus')} novalidate class="mt-6 flex flex-col gap-5">
                <div class="grid gap-5 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <Label for="label">Label</Label>
                        <Input
                            id="label"
                            type="text"
                            required
                            autofocus
                            bind:value={form.label}
                            placeholder="e.g. Reports"
                            aria-invalid={Boolean(form.errors.label)}
                            class="h-9"
                        />
                        {#if form.errors.label}<p class="text-xs text-destructive">{form.errors.label}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="href">Href</Label>
                        <Input
                            id="href"
                            type="text"
                            required
                            bind:value={form.href}
                            placeholder="e.g. /reports or # for group"
                            aria-invalid={Boolean(form.errors.href)}
                            class="h-9 font-mono"
                        />
                        {#if form.errors.href}<p class="text-xs text-destructive">{form.errors.href}</p>{/if}
                    </div>
                </div>

                <div class="grid gap-5 sm:grid-cols-2">
                    <div class="flex flex-col gap-1.5">
                        <Label for="parent_id">
                            Parent Menu <span class="font-normal text-muted-foreground">(optional)</span>
                        </Label>
                        <Select.Root
                            type="single"
                            value={parentValue}
                            onValueChange={(value) => (form.parent_id = value === NO_PARENT ? null : Number(value))}
                        >
                            <Select.Trigger id="parent_id" class="h-9 w-full">
                                {parentLabel}
                            </Select.Trigger>
                            <Select.Content>
                                <Select.Item value={NO_PARENT} label="None (Top-level menu)" />
                                {#each parentOptions as option (option.id)}
                                    <Select.Item value={String(option.id)} label={option.label} />
                                {/each}
                            </Select.Content>
                        </Select.Root>
                        {#if form.errors.parent_id}<p class="text-xs text-destructive">{form.errors.parent_id}</p>{/if}
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <Label for="sort_order">Sort Order</Label>
                        <Input
                            id="sort_order"
                            type="number"
                            min={0}
                            value={form.sort_order}
                            oninput={(e) => (form.sort_order = Number(e.currentTarget.value) || 0)}
                            class="h-9"
                        />
                        {#if form.errors.sort_order}<p class="text-xs text-destructive">
                                {form.errors.sort_order}
                            </p>{/if}
                    </div>
                </div>

                <div class="flex flex-col gap-1.5">
                    <Label for="active_prefix">
                        Active URL Prefix <span class="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                        id="active_prefix"
                        type="text"
                        bind:value={form.active_prefix}
                        placeholder="Defaults to href when left blank"
                        class="h-9 font-mono"
                    />
                    {#if form.errors.active_prefix}
                        <p class="text-xs text-destructive">{form.errors.active_prefix}</p>
                    {/if}
                </div>

                <div class="flex flex-col gap-2">
                    <span class="text-sm font-medium">Icon</span>
                    <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {#each SIDEBAR_ICON_OPTIONS as option (option.value)}
                            {@const Icon = option.icon}
                            <button
                                type="button"
                                onclick={() => (form.icon = option.value)}
                                class={cn(
                                    'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors',
                                    form.icon === option.value
                                        ? 'border-primary bg-primary/10 text-primary'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                )}
                            >
                                <Icon class="size-4 shrink-0" />
                                <span class="truncate">{option.label}</span>
                            </button>
                        {/each}
                    </div>
                    {#if form.errors.icon}<p class="text-xs text-destructive">{form.errors.icon}</p>{/if}
                </div>

                <div class="flex flex-col gap-2">
                    <span class="text-sm font-medium">
                        User Access Levels
                        <span class="font-normal text-muted-foreground">(leave unchecked to allow all)</span>
                    </span>
                    <div class="grid gap-2 sm:grid-cols-3">
                        {#each accessLevels as level (level.id)}
                            <Label
                                class="cursor-pointer gap-2.5 rounded-lg border border-border px-3 py-2 hover:bg-muted/40"
                            >
                                <Checkbox
                                    checked={form.access_level_ids.includes(level.id)}
                                    onCheckedChange={(checked) => setAccessLevel(level.id, checked)}
                                />
                                <span class="truncate font-medium">{level.name}</span>
                            </Label>
                        {/each}
                    </div>
                </div>

                <Label class="cursor-pointer gap-2.5 leading-normal">
                    <Checkbox bind:checked={form.is_active} />
                    <span class="font-medium">Active</span>
                    <span class="font-normal text-muted-foreground">(visible in sidebar)</span>
                </Label>

                <div class="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                    <Link href="/sidebar-menus" class={buttonVariants({ variant: 'outline' })}>Cancel</Link>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing ? 'Creating...' : 'Create Menu'}
                    </Button>
                </div>
            </form>
        </div>
    </div>
</AppLayout>
