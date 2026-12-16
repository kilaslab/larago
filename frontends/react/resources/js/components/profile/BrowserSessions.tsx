import { Monitor, Smartphone } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import type { BrowserSession } from '@/types/user';

import ConfirmPasswordDialog from './ConfirmPasswordDialog';
import ProfileSection from './ProfileSection';

const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
];

function lastActive(iso: string): string {
    const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
    const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    }
    return 'just now';
}

// sessions is null when the session driver can't list them; logging out the
// other browsers still works then.
export default function BrowserSessions({ sessions }: { sessions: BrowserSession[] | null }) {
    const [confirming, setConfirming] = useState(false);

    return (
        <>
            <ProfileSection
                title="Browser sessions"
                description="See where you are signed in, and sign out of every other browser and device."
            >
                {sessions && sessions.length > 0 && (
                    <ul className="mb-5 flex flex-col gap-4">
                        {sessions.map((session, index) => (
                            <li key={index} className="flex items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-fu-sm bg-fu-hover text-fu-muted">
                                    {session.agent.is_desktop ? (
                                        <Monitor className="size-4" />
                                    ) : (
                                        <Smartphone className="size-4" />
                                    )}
                                </span>
                                <div className="min-w-0 text-sm">
                                    <p className="truncate">
                                        {session.agent.platform} · {session.agent.browser}
                                    </p>
                                    <p className="truncate text-xs text-fu-muted">
                                        {session.ip_address || 'Unknown address'} ·{' '}
                                        {session.is_current_device ? (
                                            <span className="font-medium text-fu-accent-text">This device</span>
                                        ) : (
                                            <>Last active {lastActive(session.last_active)}</>
                                        )}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
                    Log out other browser sessions
                </Button>
            </ProfileSection>

            <ConfirmPasswordDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="Log out other browser sessions"
                description="Enter your password to sign out of every other browser and device, and of apps signed in with an API token. This one stays signed in."
                action="/user/other-browser-sessions"
                confirmLabel="Log out other sessions"
                processingLabel="Logging out..."
            />
        </>
    );
}
