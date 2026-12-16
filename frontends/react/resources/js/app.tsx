import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';

import { initializeAppearance } from '@/hooks/use-appearance';

initializeAppearance();

void createInertiaApp({
    serverHead: true,
    progress: {
        color: 'var(--fu-accent)',
    },
});
