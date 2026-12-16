import { Link, usePage } from '@inertiajs/react';

import type { SharedProps } from '@/types/shared';

// html comes from the Markdown files in resources/markdown, never from users.
export default function LegalDocument({ html }: { html: string }) {
    const appName = (usePage().props as SharedProps).name || 'Admin Panel';

    return (
        <div className="min-h-screen bg-fu-page px-6 py-10 text-fu-ink">
            <main className="mx-auto flex max-w-2xl flex-col gap-8">
                <Link href="/" className="self-start text-[15px] font-medium tracking-[-0.02em]">
                    {appName}
                </Link>
                <article
                    className="text-sm leading-relaxed text-fu-muted [&_a]:text-fu-accent-text [&_a]:underline [&_h1]:mb-4 [&_h1]:text-2xl [&_h1]:font-medium [&_h1]:tracking-[-0.03em] [&_h1]:text-fu-ink [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-medium [&_h2]:text-fu-ink [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            </main>
        </div>
    );
}
