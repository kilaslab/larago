import inertia from '@inertiajs/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import laravel from 'laravel-vite-plugin';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.ts'],
            refresh: false,
            detectTls: false,
        }),
        // @lgs-if ssr
        // Server-side rendering: npm run build:ssr writes bootstrap/ssr/app.js,
        // which npm run ssr serves for the Go app (INERTIA_SSR=true). In
        // development the Vite server renders the pages itself. The SSR server
        // has no authentication and answers /shutdown, so it listens on
        // 127.0.0.1 only; the Go app beside it is its one client.
        inertia({ ssr: { host: '127.0.0.1' } }),
        // @lgs-end
        // @lgs-if !ssr
        // Client-side rendering only: the browser renders every page.
        inertia({ ssr: false }),
        // @lgs-end
        svelte(),
        tailwindcss(),
    ],
    resolve: {
        alias: { '@': fileURLToPath(new URL('./resources/js', import.meta.url)) },
    },
    // @lgs-if ssr
    // Bundle every package into the SSR build, so bootstrap/ssr/app.js runs
    // with node alone, without node_modules (see the Dockerfile).
    ssr: { noExternal: true },
    // @lgs-end
    server: {
        host: 'localhost',
        watch: { ignored: ['**/storage/**'] },
    },
});
