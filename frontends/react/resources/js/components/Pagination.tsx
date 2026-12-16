import { Link } from '@inertiajs/react';

import { buttonVariants } from '@/components/ui/button';
import type { PaginationLink } from '@/types/user';

const entities: Record<string, string> = {
    '&laquo;': '«',
    '&raquo;': '»',
    '&lsaquo;': '‹',
    '&rsaquo;': '›',
    '&hellip;': '…',
    '&nbsp;': ' ',
    '&quot;': '"',
    '&#039;': "'",
    '&#39;': "'",
    '&lt;': '<',
    '&gt;': '>',
    '&amp;': '&',
};

/**
 * The labels come from the server's paginator, such as "&laquo; Previous".
 * Decode the few entities it uses so the label renders as plain text.
 */
function decodeLabel(label: string): string {
    return label.replace(
        /&(?:laquo|raquo|lsaquo|rsaquo|hellip|nbsp|quot|#0?39|lt|gt|amp);/g,
        (entity) => entities[entity],
    );
}

export default function Pagination({
    links,
    from,
    to,
    total,
    noun,
}: {
    links: PaginationLink[];
    from: number | null;
    to: number | null;
    total: number;
    noun: string;
}) {
    return (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-muted-foreground">
                Showing {from ?? 0} to {to ?? 0} of {total} {noun}
            </p>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
                {links.map((link, index) =>
                    link.url ? (
                        <Link
                            key={index}
                            href={link.url}
                            preserveState
                            aria-current={link.active ? 'page' : undefined}
                            className={buttonVariants({ variant: link.active ? 'default' : 'outline', size: 'sm' })}
                        >
                            {decodeLabel(link.label)}
                        </Link>
                    ) : (
                        <span
                            key={index}
                            className="inline-flex h-7 items-center px-2.5 text-xs text-muted-foreground opacity-50"
                        >
                            {decodeLabel(link.label)}
                        </span>
                    ),
                )}
            </nav>
        </div>
    );
}
