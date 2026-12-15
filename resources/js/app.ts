import '../css/app.css';
import { createInertiaApp } from '@inertiajs/svelte';

void createInertiaApp({
    serverHead: true,
    progress: {
        color: 'var(--fu-accent)',
    },
});
