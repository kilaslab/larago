import { Form } from '@inertiajs/react';

import { Button } from '@/components/ui/button';

export function VerifyEmailNotice({ email }: { email: string }) {
    return (
        <>
            <p className="text-sm text-fu-muted">
                We sent a verification link to <span className="font-medium text-fu-ink">{email}</span>. It expires in
                an hour. Didn't get it? Check your spam folder or ask for another one.
            </p>

            <Form action="/email/verification-notification" method="post" className="mt-6">
                {({ processing }) => (
                    <Button type="submit" className="w-full" disabled={processing}>
                        {processing ? 'Sending…' : 'Send the link again'}
                    </Button>
                )}
            </Form>
        </>
    );
}
