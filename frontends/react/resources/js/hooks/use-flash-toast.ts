import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

// Shows the server's flash "toast" message once per visit that carries it.
export function useFlashToast() {
    const { flash } = usePage();
    const message = (flash as Record<string, unknown> | undefined)?.toast;

    useEffect(() => {
        if (typeof message === 'string' && message !== '') {
            toast.success(message);
        }
    }, [flash, message]);
}
