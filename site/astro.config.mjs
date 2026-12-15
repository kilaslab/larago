// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// SITE_URL and BASE_PATH come from the deploy workflow (GitHub Pages serves a
// project site under /<repo>/). Locally the site runs at /.
export default defineConfig({
    site: process.env.SITE_URL ?? 'https://underworld14.github.io',
    base: process.env.BASE_PATH ?? '/',
    integrations: [
        starlight({
            title: 'laravel-go-svelte',
            description: 'A SaaS starter on Laravel for Go, Inertia and Svelte 5, installed with one command.',
            logo: { src: './src/assets/logo.svg' },
            favicon: '/favicon.svg',
            social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/underworld14/laravel-go-svelte' }],
            editLink: { baseUrl: 'https://github.com/underworld14/laravel-go-svelte/edit/main/site/' },
            customCss: ['@fontsource-variable/geist', '@fontsource-variable/geist-mono', './src/styles/starlight.css'],
            sidebar: [
                {
                    label: 'Start here',
                    items: ['docs/getting-started', 'docs/cli', 'docs/ai-agents'],
                },
                {
                    label: 'Guides',
                    items: ['docs/templates', 'docs/databases', 'docs/theming', 'docs/api-auth', 'docs/deployment'],
                },
                {
                    label: 'Project',
                    items: ['docs/contributing', 'docs/credits'],
                },
            ],
        }),
    ],
});
