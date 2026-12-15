// Lint and format choices for the frontend. No Node imports here: the
// website's configurator runs this file in the browser.
//
// ESLint + Prettier is the default because it is the only choice that fully
// understands .svelte files: eslint-plugin-svelte lints markup and runes, and
// prettier-plugin-svelte is the formatter the Svelte team maintains. Biome
// formats and lints .svelte too, but its Svelte support is still marked
// partial and it rejects some valid Svelte 5 syntax. Oxlint lints only the
// <script> part of a .svelte file and oxfmt does not format .svelte at all,
// so the oxc choice pairs Oxlint with Prettier.

export const LINTERS = {
    eslint: 'ESLint + Prettier (recommended: full .svelte support)',
    biome: 'Biome (one fast tool; Svelte support is partial)',
    oxc: 'Oxlint + Prettier (fastest lint; scripts only in .svelte)',
};

export const LINTER_LABELS = { eslint: 'ESLint + Prettier', biome: 'Biome', oxc: 'Oxlint + Prettier' };

export const DEFAULT_LINTER = 'eslint';
