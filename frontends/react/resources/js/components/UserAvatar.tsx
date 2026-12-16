import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

function initials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

// The initials show until the photo loads, and stay when there is none.
export default function UserAvatar({
    name,
    photoUrl,
    className,
}: {
    name: string;
    photoUrl?: string | null;
    className?: string;
}) {
    return (
        <Avatar className={cn('size-8', className)}>
            {photoUrl && <AvatarImage src={photoUrl} alt={name} />}
            <AvatarFallback className="bg-fu-accent-soft text-xs font-medium text-fu-accent-text">
                {initials(name)}
            </AvatarFallback>
        </Avatar>
    );
}
