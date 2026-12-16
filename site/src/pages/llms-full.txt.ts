import type { APIRoute } from 'astro';

// Every docs page as plain Markdown in sidebar order, for pasting into an
// agent's context. Built at build time, like llms.txt.
const ORDER = [
    'getting-started',
    'cli',
    'ai-agents',
    'templates',
    'account',
    'databases',
    'theming',
    'api-auth',
    'deployment',
    'contributing',
    'credits',
];

const pages = import.meta.glob<string>('../content/docs/docs/*.{md,mdx}', { query: '?raw', import: 'default', eager: true });

function slug(path: string) {
    return path.split('/').pop()!.replace(/\.mdx?$/, '');
}

function toMarkdown(raw: string) {
    const match = raw.match(/^---\n([\s\S]*?)\n---\n/);
    const front = match?.[1] ?? '';
    const title = front.match(/^title:\s*(.*)$/m)?.[1]?.trim() ?? '';
    const description = front.match(/^description:\s*(.*)$/m)?.[1]?.trim() ?? '';
    const body = raw
        .slice(match?.[0].length ?? 0)
        .split('\n')
        .filter((line) => !/^import\s.+from\s/.test(line))
        .map((line) => line.replace(/^(\s*)<TabItem label="([^"]+)">\s*$/, '$1**$2**'))
        .filter((line) => !/^\s*<\/?(Steps|Tabs|TabItem)>\s*$/.test(line))
        .join('\n')
        .trim();
    return [`# ${title}`, description, body].filter(Boolean).join('\n\n');
}

export const GET: APIRoute = ({ site }) => {
    const base = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'), site);
    const sections = Object.entries(pages)
        .map(([path, raw]) => ({ slug: slug(path), raw }))
        .sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99))
        .map(({ slug, raw }) => `${toMarkdown(raw)}\n\nSource: ${new URL(`docs/${slug}/`, base)}`);
    const text = [
        '# larago docs\n\n> A SaaS starter on Laravel for Go (go.laravel.com), Inertia and Svelte 5 that compiles to one Go binary.',
        ...sections,
    ].join('\n\n---\n\n');
    return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
