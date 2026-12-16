// Search input with shortcut hint. Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo
import { Search } from 'lucide-react';
import type { ChangeEvent, ComponentProps } from 'react';

import { cn } from '@/lib/utils';

type Props = ComponentProps<'input'> & {
    shortcut?: string;
    /** Called with the new text on every change, next to the usual onChange. */
    onValueChange?: (value: string) => void;
};

export default function SearchField({
    shortcut = '⌘K',
    className = '',
    placeholder = 'Search',
    onChange,
    onValueChange,
    ref,
    ...rest
}: Props) {
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        onChange?.(event);
        onValueChange?.(event.target.value);
    }

    return (
        <label
            className={cn(
                'flex h-9 w-full max-w-72 items-center gap-2 rounded-fu-sm border border-fu-line-strong bg-fu-surface pr-1.5 pl-2.5 text-sm transition-[border-color] focus-within:border-fu-accent',
                className,
            )}
        >
            <Search className="size-4 shrink-0 text-fu-muted" />
            <input
                ref={ref}
                type="search"
                placeholder={placeholder}
                className="w-full min-w-0 bg-transparent text-fu-ink outline-none placeholder:text-fu-faint"
                onChange={handleChange}
                {...rest}
            />
            {shortcut && (
                <kbd className="rounded-fu-xs border border-fu-line bg-fu-sunken px-1.5 py-0.5 font-fu-mono text-[11px] text-fu-muted">
                    {shortcut}
                </kbd>
            )}
        </label>
    );
}
