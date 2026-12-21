import tailwindcss from '@tailwindcss/vite';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css'],
            // The pages are Go templates in resources/views: saving one
            // reloads the browser while npm run dev runs.
            refresh: ['resources/views/**'],
            detectTls: false,
        }),
        tailwindcss(),
    ],
    server: {
        host: 'localhost',
        watch: { ignored: ['**/storage/**'] },
    },
});
