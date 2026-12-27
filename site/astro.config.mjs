// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// SITE_URL and BASE_PATH come from the deploy workflow (GitHub Pages serves a
// project site under /<repo>/). Locally the site runs at /.
const site = process.env.SITE_URL ?? 'https://kilaslab.github.io';
const base = process.env.BASE_PATH ?? '/';
const ogImage = new URL(`${base.replace(/\/?$/, '/')}og.png`, site).href;

export default defineConfig({
    site,
    base,
    integrations: [
        starlight({
            title: 'larago',
            description: 'A SaaS starter on Laravel for Go, Inertia and Svelte 5, installed with one command.',
            logo: { src: './src/assets/logo.svg' },
            favicon: '/favicon.svg',
            head: [
                { tag: 'meta', attrs: { property: 'og:image', content: ogImage } },
                { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
            ],
            social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/kilaslab/larago' }],
            editLink: { baseUrl: 'https://github.com/kilaslab/larago/edit/main/site/' },
            customCss: ['@fontsource-variable/geist', '@fontsource-variable/geist-mono', './src/styles/starlight.css'],
            sidebar: [
                {
                    label: 'Start here',
                    items: ['docs/getting-started', 'docs/cli', 'docs/ai-agents'],
                },
                {
                    label: 'Guides',
                    items: ['docs/templates', 'docs/account', 'docs/assistant', 'docs/databases', 'docs/theming', 'docs/api-auth', 'docs/deployment'],
                },
                {
                    label: 'Project',
                    items: ['docs/contributing', 'docs/credits'],
                },
            ],
        }),
    ],
});
