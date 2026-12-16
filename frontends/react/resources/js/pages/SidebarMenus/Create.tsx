import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';
import { SIDEBAR_ICON_OPTIONS } from '@/lib/sidebar-icons';
import { cn } from '@/lib/utils';
import type { SidebarMenu, UserAccessLevel } from '@/types/sidebar-menu';

const NO_PARENT = 'none';

// Mirrors StoreSidebarMenu in handlers/sidebar_menus_handler.go.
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

export default function Create({
    parentOptions,
    accessLevels,
}: {
    parentOptions: SidebarMenu[];
    accessLevels: UserAccessLevel[];
}) {
    const form = useZodForm(schema, {
        defaultValues: {
            parent_id: null,
            label: '',
            href: '',
            icon: 'layout-dashboard',
            active_prefix: '',
            sort_order: 0,
            is_active: true,
            access_level_ids: [],
        },
    });
    const { errors, isSubmitting } = form.formState;

    return (
        <AppLayout>
            <div className="mx-auto max-w-2xl">
                <div className="mb-6">
                    <Link
                        href="/sidebar-menus"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to Sidebar Menus
                    </Link>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">New Sidebar Menu</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Add a navigation item and choose which user access levels can view it.
                        </p>
                    </div>

                    <form
                        onSubmit={form.handleSubmit(submitTo(form, 'post', '/sidebar-menus'))}
                        className="mt-6 flex flex-col gap-5"
                        noValidate
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="label">Label</Label>
                                <Input
                                    id="label"
                                    type="text"
                                    required
                                    autoFocus
                                    {...form.register('label')}
                                    placeholder="e.g. Reports"
                                    aria-invalid={Boolean(errors.label)}
                                    className="h-9"
                                />
                                {errors.label && <p className="text-xs text-destructive">{errors.label.message}</p>}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="href">Href</Label>
                                <Input
                                    id="href"
                                    type="text"
                                    required
                                    {...form.register('href')}
                                    placeholder="e.g. /reports or # for group"
                                    aria-invalid={Boolean(errors.href)}
                                    className="h-9 font-mono"
                                />
                                {errors.href && <p className="text-xs text-destructive">{errors.href.message}</p>}
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="parent_id">
                                    Parent Menu <span className="font-normal text-muted-foreground">(optional)</span>
                                </Label>
                                <Controller
                                    control={form.control}
                                    name="parent_id"
                                    render={({ field }) => (
                                        <Select
                                            value={field.value === null ? NO_PARENT : String(field.value)}
                                            onValueChange={(value) =>
                                                field.onChange(value === NO_PARENT ? null : Number(value))
                                            }
                                        >
                                            <SelectTrigger id="parent_id" className="h-9 w-full">
                                                <SelectValue>
                                                    {parentOptions.find((option) => option.id === field.value)?.label ??
                                                        'None (Top-level menu)'}
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value={NO_PARENT}>None (Top-level menu)</SelectItem>
                                                {parentOptions.map((option) => (
                                                    <SelectItem key={option.id} value={String(option.id)}>
                                                        {option.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {errors.parent_id && (
                                    <p className="text-xs text-destructive">{errors.parent_id.message}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="sort_order">Sort Order</Label>
                                <Input
                                    id="sort_order"
                                    type="number"
                                    min={0}
                                    {...form.register('sort_order', { setValueAs: (value) => Number(value) || 0 })}
                                    className="h-9"
                                />
                                {errors.sort_order && (
                                    <p className="text-xs text-destructive">{errors.sort_order.message}</p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="active_prefix">
                                Active URL Prefix <span className="font-normal text-muted-foreground">(optional)</span>
                            </Label>
                            <Input
                                id="active_prefix"
                                type="text"
                                {...form.register('active_prefix')}
                                placeholder="Defaults to href when left blank"
                                className="h-9 font-mono"
                            />
                            {errors.active_prefix && (
                                <p className="text-xs text-destructive">{errors.active_prefix.message}</p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-medium">Icon</span>
                            <Controller
                                control={form.control}
                                name="icon"
                                render={({ field }) => (
                                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {SIDEBAR_ICON_OPTIONS.map((option) => {
                                            const Icon = option.icon;

                                            return (
                                                <button
                                                    key={option.value}
                                                    type="button"
                                                    onClick={() => field.onChange(option.value)}
                                                    className={cn(
                                                        'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors',
                                                        field.value === option.value
                                                            ? 'border-primary bg-primary/10 text-primary'
                                                            : 'border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                                    )}
                                                >
                                                    <Icon className="size-4 shrink-0" />
                                                    <span className="truncate">{option.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            />
                            {errors.icon && <p className="text-xs text-destructive">{errors.icon.message}</p>}
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-medium">
                                User Access Levels{' '}
                                <span className="font-normal text-muted-foreground">
                                    (leave unchecked to allow all)
                                </span>
                            </span>
                            <Controller
                                control={form.control}
                                name="access_level_ids"
                                render={({ field }) => (
                                    <div className="grid gap-2 sm:grid-cols-3">
                                        {accessLevels.map((level) => (
                                            <Label
                                                key={level.id}
                                                className="cursor-pointer gap-2.5 rounded-lg border border-border px-3 py-2 hover:bg-muted/40"
                                            >
                                                <Checkbox
                                                    checked={field.value.includes(level.id)}
                                                    onCheckedChange={(checked) => {
                                                        const others = field.value.filter((id) => id !== level.id);
                                                        field.onChange(
                                                            checked === true ? [...others, level.id] : others,
                                                        );
                                                    }}
                                                />
                                                <span className="truncate font-medium">{level.name}</span>
                                            </Label>
                                        ))}
                                    </div>
                                )}
                            />
                        </div>

                        <Label className="cursor-pointer gap-2.5 leading-normal">
                            <Controller
                                control={form.control}
                                name="is_active"
                                render={({ field }) => (
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={(checked) => field.onChange(checked === true)}
                                    />
                                )}
                            />
                            <span className="font-medium">Active</span>
                            <span className="font-normal text-muted-foreground">(visible in sidebar)</span>
                        </Label>

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                            <Link href="/sidebar-menus" className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Creating...' : 'Create Menu'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
