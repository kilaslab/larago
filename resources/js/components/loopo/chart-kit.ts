/**
 * Chart helpers for the Loopo components.
 *
 * Ported from Loopo by Ingot UI (MIT), https://github.com/jubayer910/Loopo.
 * Unlike the original, colours may be any CSS colour, including theme variables such as
 * `var(--fu-accent)`, so tints are built with `color-mix()` instead of hex maths.
 */

const pct = (amount: number) => Math.round(amount * 1000) / 10 + '%';

/** Mix `color` toward `to` (white by default) by `amount` (0..1). */
export function mix(color: string, amount: number, to = '#ffffff') {
    return `color-mix(in srgb, ${color}, ${to} ${pct(amount)})`;
}

/** Soft tint that fades toward --fu-mix: pale on light, dim on dark. */
export function soft(color: string, amount: number) {
    return `color-mix(in srgb, ${color}, var(--fu-mix, #ffffff) ${pct(amount)})`;
}

/** `color` at `opacity` (0..1). */
export function alpha(color: string, opacity: number) {
    return `color-mix(in srgb, ${color} ${pct(opacity)}, transparent)`;
}

/** Unique ids for the gradients, hatch pattern and shadow filter of one chart. */
export function chartIds(id: string) {
    const base = id.replace(/[^a-zA-Z0-9]/g, '');
    return {
        grad: (key: string) => `g${base}${key}`,
        area: (key: string) => `a${base}${key}`,
        hatch: `h${base}`,
        shadow: `s${base}`,
    };
}
export type ChartIds = ReturnType<typeof chartIds>;

/** Deterministic pseudo-random walk, so demo data looks real and stays stable between renders. */
export function seededSeries(seed: number, n: number, start: number, drift: number, vol: number) {
    let s = seed;
    let v = start;
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
        s = (s * 9301 + 49297) % 233280;
        const r = s / 233280 - 0.5;
        v = Math.max(start * 0.2, v + drift + r * vol);
        out.push(Math.round(v));
    }
    return out;
}

/** SVG path through points. */
export function linePath(points: [number, number][]) {
    return points.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
}

export const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export type DonutSlice = { label: string; value: number; color: string };
export type RankedRow = { label: string; value: number; code?: string };
export type Cohort = { label: string; size: number; values: number[] };
