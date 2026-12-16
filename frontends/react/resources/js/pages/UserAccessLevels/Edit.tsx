import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import type { UserAccessLevel } from '@/types/sidebar-menu';

// Mirrors UpdateUserAccessLevel in handlers/user_access_levels_handler.go.
const schema = z.object({
    name: z.string().trim().min(1, 'Enter a name.').max(255, 'The name may not be greater than 255 characters.'),
    slug: z
        .string()
        .trim()
        .min(1, 'Enter a slug.')
        .max(100, 'The slug may not be greater than 100 characters.')
        .toLowerCase(),
    level: z
        .number({ error: 'Enter a level as a number.' })
        .int('Level must be a whole number.')
        .min(0, 'Level must be 0 or more.'),
    description: z.string().max(500, 'The description may not be greater than 500 characters.'),
});

export default function Edit({ accessLevel }: { accessLevel: UserAccessLevel }) {
    const form = useZodForm(schema, {
        defaultValues: {
            name: accessLevel.name,
            slug: accessLevel.slug,
            level: accessLevel.level,
            description: accessLevel.description ?? '',
        },
    });
    const { errors, isSubmitting } = form.formState;
    const isSuperAdmin = accessLevel.slug === 'super_admin';

    return (
        <AppLayout>
            <div className="mx-auto max-w-2xl">
                <div className="mb-6">
                    <Link
                        href="/user-access-levels"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to user access levels
                    </Link>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">Edit access level</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Update details for <span className="font-medium text-foreground">{accessLevel.name}</span>.
                        </p>
                    </div>

                    <form
                        onSubmit={form.handleSubmit(submitTo(form, 'put', `/user-access-levels/${accessLevel.id}`))}
                        className="mt-6 flex flex-col gap-5"
                        noValidate
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    {...form.register('name')}
                                    aria-invalid={Boolean(errors.name)}
                                    className="h-9"
                                />
                                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    type="text"
                                    required
                                    readOnly={isSuperAdmin}
                                    {...form.register('slug')}
                                    aria-invalid={Boolean(errors.slug)}
                                    className={cn('h-9 font-mono', isSuperAdmin && 'bg-muted/50 text-muted-foreground')}
                                />
                                {isSuperAdmin && (
                                    <p className="text-xs text-muted-foreground">
                                        The super_admin slug is protected and cannot be changed.
                                    </p>
                                )}
                                {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="level">Level</Label>
                            <Input
                                id="level"
                                type="number"
                                min={0}
                                required
                                {...form.register('level', { valueAsNumber: true })}
                                aria-invalid={Boolean(errors.level)}
                                className="h-9"
                            />
                            {errors.level && <p className="text-xs text-destructive">{errors.level.message}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                rows={3}
                                {...form.register('description')}
                                placeholder="Optional description of this access level"
                                aria-invalid={Boolean(errors.description)}
                            />
                            {errors.description && (
                                <p className="text-xs text-destructive">{errors.description.message}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
                            <Link href="/user-access-levels" className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving…' : 'Save changes'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
