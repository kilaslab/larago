import { router, useHttp } from '@inertiajs/react';
import { type Ref, useId, useImperativeHandle, useState } from 'react';

import { confirmPasswordSchema } from '@/components/confirm-password.schema';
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

export type ConfirmPasswordDialogHandle = { start: () => Promise<void> };

// start() sends method to action. It asks for the password first only when
// the last confirmation is older than the server's window (3 hours), or when
// the server refuses the action for that reason.
export default function ConfirmPasswordDialog({
    ref,
    title,
    description,
    action,
    method = 'post',
    destructive = false,
    confirmLabel,
    processingLabel,
}: {
    ref?: Ref<ConfirmPasswordDialogHandle>;
    title: string;
    description: string;
    action: string;
    method?: 'post' | 'delete';
    destructive?: boolean;
    confirmLabel: string;
    processingLabel: string;
}) {
    const id = useId();
    const [open, setOpen] = useState(false);
    const [running, setRunning] = useState(false);
    const status = useHttp<Record<string, never>, { confirmed: boolean }>({});
    const form = useZodForm(confirmPasswordSchema, { defaultValues: { password: '' } });
    const { errors, isSubmitting } = form.formState;

    function run() {
        setRunning(true);
        router.visit(action, {
            method,
            preserveScroll: true,
            onError: (errors) => {
                if (errors.password) setOpen(true);
            },
            onFinish: () => setRunning(false),
        });
    }

    useImperativeHandle(ref, () => ({
        async start() {
            if (running || status.processing) return;
            const response = await status.get('/user/confirmed-password-status');
            if (response?.confirmed) run();
            else setOpen(true);
        },
    }));

    function close() {
        if (isSubmitting) return;
        form.reset();
        setOpen(false);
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
                        submitTo(form, 'post', '/user/confirm-password', {
                            onSuccess: () => {
                                form.reset();
                                setOpen(false);
                                run();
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
                        <Label htmlFor={`${id}-password`}>Current password</Label>
                        <Input
                            id={`${id}-password`}
                            type="password"
                            required
                            autoFocus
                            autoComplete="current-password"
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
