import { Rocket } from 'lucide-react';

import { EmptyState } from '@/components/loopo';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/AppLayout';

export default function Dashboard() {
    return (
        <AppLayout>
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="text-2xl font-medium tracking-[-0.03em] text-fu-ink">Dashboard</h1>
                    <p className="mt-1 text-sm text-fu-muted">You are signed in. This page is yours to build.</p>
                </div>

                <EmptyState
                    icon={Rocket}
                    title="Nothing here yet"
                    description="Add a page in resources/js/pages and a route in routes/web.go. The Loopo components in @/components/loopo are ready to use."
                    action={
                        <Button asChild>
                            <a href="https://github.com/kilaslab/larago" target="_blank" rel="noreferrer">
                                Read the docs
                            </a>
                        </Button>
                    }
                />
            </div>
        </AppLayout>
    );
}
