<script lang="ts">
    import { Link, page } from '@inertiajs/svelte';

    import type { SharedProps } from '@/types/shared';

    // html comes from the Markdown files in resources/markdown, never from users.
    let { html }: { html: string } = $props();

    const appName = $derived((page.props as SharedProps).name || 'Admin Panel');
</script>

<div class="min-h-screen bg-fu-page px-6 py-10 text-fu-ink">
    <main class="mx-auto flex max-w-2xl flex-col gap-8">
        <Link href="/" class="self-start text-[15px] font-medium tracking-[-0.02em]">{appName}</Link>
        <article
            class="text-sm leading-relaxed text-fu-muted [&_a]:text-fu-accent-text [&_a]:underline [&_h1]:mb-4 [&_h1]:text-2xl [&_h1]:font-medium [&_h1]:tracking-[-0.03em] [&_h1]:text-fu-ink [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-medium [&_h2]:text-fu-ink [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
        >
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html html}
        </article>
    </main>
</div>
