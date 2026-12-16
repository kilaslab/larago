import { Link } from '@inertiajs/react';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ResetLinkInvalid() {
    return (
        <div className="flex flex-col gap-4 text-center">
            <p className="text-sm text-muted-foreground">Please request a new password reset link to continue.</p>
            <Link href="/forgot-password" className={cn(buttonVariants(), 'w-full')}>
                Request new reset link
            </Link>
        </div>
    );
}
