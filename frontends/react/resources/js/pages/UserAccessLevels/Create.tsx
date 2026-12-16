import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type ChangeEvent, useState } from 'react';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/AppLayout';
import { submitTo, useZodForm } from '@/lib/form';

// Mirrors StoreUserAccessLevel in handlers/user_access_levels_handler.go.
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

function toSlug(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

export default function Create() {
    const form = useZodForm(schema, {
        defaultValues: { name: '', slug: '', level: 10, description: '' },
    });
    const [slugEdited, setSlugEdited] = useState(false);
    const { errors, isSubmitting } = form.formState;

    return (
        <AppLayout>
            <div className="mx-auto max-w-2xl">
                <div className="mb-6">
                    <Link
                        href="/user-access-levels"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to User Access Levels
                    </Link>
                </div>

                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">New Access Level</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Define a new role access level for users and sidebar menu permissions.
                        </p>
                    </div>

                    <form
                        onSubmit={form.handleSubmit(submitTo(form, 'post', '/user-access-levels'))}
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
                                    {...form.register('name', {
                                        onChange: (e: ChangeEvent<HTMLInputElement>) => {
                                            if (!slugEdited) form.setValue('slug', toSlug(e.target.value));
                                        },
                                    })}
                                    placeholder="e.g. Moderator"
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
                                    {...form.register('slug', { onChange: () => setSlugEdited(true) })}
                                    placeholder="e.g. moderator"
                                    aria-invalid={Boolean(errors.slug)}
                                    className="h-9 font-mono"
                                />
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
                                {isSubmitting ? 'Creating...' : 'Create Access Level'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
