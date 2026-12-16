import { useSyncExternalStore } from 'react';

export type Appearance = 'light' | 'dark';

const STORAGE_KEY = 'appearance';

const listeners = new Set<() => void>();
let current: Appearance | null = null;

function readInitial(): Appearance {
    if (typeof window === 'undefined') {
        return 'light';
    }

    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
            return stored;
        }
    } catch {
        // localStorage can throw (private mode, disabled storage); fall back to the OS preference.
    }

    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(appearance: Appearance) {
    if (typeof document === 'undefined') {
        return;
    }

    document.documentElement.classList.toggle('dark', appearance === 'dark');
    document.documentElement.style.colorScheme = appearance;
}

function getSnapshot(): Appearance {
    if (current === null) {
        current = readInitial();
        apply(current);
    }

    return current;
}

function getServerSnapshot(): Appearance {
    return 'light';
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

export function setAppearance(appearance: Appearance) {
    current = appearance;

    try {
        window.localStorage.setItem(STORAGE_KEY, appearance);
    } catch {
        // Ignore storage failures; the in-memory value still applies for this page view.
    }

    apply(appearance);
    listeners.forEach((listener) => listener());
}

/** Applies the stored (or OS) appearance to <html> before React renders. Call once from the app entry. */
export function initializeAppearance() {
    if (typeof window !== 'undefined') {
        getSnapshot();
    }
}

export function useAppearance() {
    const appearance = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    return { appearance, setAppearance } as const;
}
