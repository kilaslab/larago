import { Progress as ProgressPrimitive } from 'radix-ui';
import * as React from 'react';

import { cn } from '@/lib/utils';

function Progress({ className, value, max = 100, ...props }: React.ComponentProps<typeof ProgressPrimitive.Root>) {
    return (
        <ProgressPrimitive.Root
            data-slot="progress"
            className={cn('bg-muted h-1 rounded-full relative flex w-full items-center overflow-x-hidden', className)}
            value={value}
            max={max}
            {...props}
        >
            <ProgressPrimitive.Indicator
                data-slot="progress-indicator"
                className="bg-primary size-full flex-1 transition-all"
                style={{ transform: `translateX(-${100 - (100 * (value ?? 0)) / (max || 1)}%)` }}
            />
        </ProgressPrimitive.Root>
    );
}

export { Progress };
