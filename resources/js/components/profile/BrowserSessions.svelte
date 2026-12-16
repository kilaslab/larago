<script lang="ts">
    import { Monitor, Smartphone } from '@lucide/svelte';

    import { Button } from '@/components/ui/button';
    import type { BrowserSession } from '@/types/user';

    import ConfirmPasswordDialog from './ConfirmPasswordDialog.svelte';
    import ProfileSection from './ProfileSection.svelte';

    // sessions is null when the session driver can't list them; logging out
    // the other browsers still works then.
    let { sessions }: { sessions: BrowserSession[] | null } = $props();

    let confirming = $state(false);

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
</script>

<ProfileSection
    title="Browser sessions"
    description="See where you are signed in, and sign out of every other browser and device."
>
    {#if sessions && sessions.length > 0}
        <ul class="mb-5 flex flex-col gap-4">
            {#each sessions as session, index (index)}
                <li class="flex items-center gap-3">
                    <span
                        class="flex size-9 shrink-0 items-center justify-center rounded-fu-sm bg-fu-hover text-fu-muted"
                    >
                        {#if session.agent.is_desktop}
                            <Monitor class="size-4" />
                        {:else}
                            <Smartphone class="size-4" />
                        {/if}
                    </span>
                    <div class="min-w-0 text-sm">
                        <p class="truncate">{session.agent.platform} · {session.agent.browser}</p>
                        <p class="truncate text-xs text-fu-muted">
                            {session.ip_address || 'Unknown address'} ·
                            {#if session.is_current_device}
                                <span class="font-medium text-fu-accent-text">This device</span>
                            {:else}
                                Last active {lastActive(session.last_active)}
                            {/if}
                        </p>
                    </div>
                </li>
            {/each}
        </ul>
    {/if}

    <Button type="button" variant="outline" onclick={() => (confirming = true)}>Log out other browser sessions</Button>
</ProfileSection>

<ConfirmPasswordDialog
    bind:open={confirming}
    title="Log out other browser sessions"
    description="Enter your password to sign out of every other browser and device, and of apps signed in with an API token. This one stays signed in."
    action="/user/other-browser-sessions"
    confirmLabel="Log out other sessions"
    processingLabel="Logging out..."
/>
