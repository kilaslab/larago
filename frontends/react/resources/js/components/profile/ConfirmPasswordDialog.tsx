import { useId } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { submitTo, useZodForm } from '@/lib/form';

const schema = z.object({ password: z.string().min(1, 'The password field is required.') });

// Asks for the current password, then sends it to action with method (DELETE
// by default). The server checks the password again; this only collects it.
export default function ConfirmPasswordDialog({
    open,
    onOpenChange,
    title,
    description,
    action,
    method = 'delete',
    destructive = true,
    confirmLabel,
    processingLabel,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    action: string;
    method?: 'post' | 'delete';
    destructive?: boolean;
    confirmLabel: string;
    processingLabel: string;
}) {
    const id = useId();
    const form = useZodForm(schema, { defaultValues: { password: '' } });
    const { errors, isSubmitting } = form.formState;

    function close() {
        if (isSubmitting) return;
        form.reset();
        onOpenChange(false);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next) close();
            }}
        >
            <DialogContent showCloseButton={false} className="sm:max-w-md">
                <form
                    onSubmit={form.handleSubmit(
                        submitTo(form, method, action, {
                            onSuccess: () => {
                                form.reset();
                                onOpenChange(false);
                            },
                            onFinish: () => form.resetField('password', { keepError: true }),
                        }),
                    )}
                    noValidate
                    className="grid gap-4"
                >
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${id}-password`}>Password</Label>
                        <Input
                            id={`${id}-password`}
                            type="password"
                            required
                            autoFocus
                            autoComplete="current-password"
                            placeholder="Your current password"
                            aria-invalid={Boolean(errors.password)}
                            className="h-9"
                            {...form.register('password')}
                        />
                        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={close} disabled={isSubmitting}>
                            Cancel
                        </Button>
                        <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={isSubmitting}>
                            {isSubmitting ? processingLabel : confirmLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
