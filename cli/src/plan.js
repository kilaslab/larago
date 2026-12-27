// What each choice removes from the template. Paths are relative to the
// project root; a directory removes everything under it.

const MAINTAINER_ONLY = ['cli', 'site', 'frontends', '.github/workflows/cli.yml', '.github/workflows/cli-publish.yml', '.github/workflows/site.yml', '.github/workflows/screenshots.yml'];

const DASHBOARD_ONLY = [
    'handlers/users',
    'handlers/useraccesslevels',
    'handlers/sidebarmenus',
    'handlers/sidebarmenuorder',
    'actions/sidebarmenus.go',
    'models/sidebar_menu.go',
    'models/user_access_level.go',
    'database/factories/sidebar_menu.go',
    'database/factories/user_access_level.go',
    'database/migrations/2026_12_03_123220_create_user_access_levels_table.go',
    'database/migrations/2026_12_03_123225_add_user_access_level_id_to_users_table.go',
    'database/migrations/2026_12_03_125228_create_sidebar_menus_table.go',
    'database/migrations/2026_12_03_125237_create_sidebar_menu_user_access_level_table.go',
    'resources/js/pages/users',
    'resources/js/pages/sidebar-menus',
    'resources/js/pages/user-access-levels',
    'resources/js/modules/users',
    'resources/js/modules/sidebar-menus',
    'resources/js/modules/user-access-levels',
    'resources/js/components/confirm-delete-dialog.svelte',
    'resources/js/components/pagination.svelte',
    'resources/js/components/confirm-delete-dialog.tsx',
    'resources/js/components/pagination.tsx',
    'tests/feature/users_test.go',
    'tests/feature/sidebar_menu_test.go',
    'tests/feature/user_access_level_test.go',
];

export const FRONTEND_SKILLS = ['inertia-frontend', 'shadcn-svelte', 'svelte-code-writer', 'svelte-core-bestpractices'];

// The React frontend lives in frontends/react, laid out like the project root.
// It replaces these Svelte files; everything else (CSS, images, views) is shared.
// The views template drops them too: cli/overlays/views brings its own
// package.json and Vite config, and Go templates in resources/views.
export const REACT_SOURCE = 'frontends/react';
export const SVELTE_SKILLS = ['shadcn-svelte', 'svelte-code-writer', 'svelte-core-bestpractices'];
const SVELTE_ONLY = [
    'resources/js',
    'resources/views/app.html',
    'package.json',
    'package-lock.json',
    'vite.config.ts',
    'vitest.config.ts',
    'svelte.config.js',
    'tsconfig.json',
    'components.json',
    '.prettierrc.json',
    'eslint.config.js',
    ...FRONTEND_SKILLS.map((skill) => `.agents/skills/${skill}`),
];

const FRONTEND = [
    'resources/js',
    'resources/css',
    'resources/images',
    'package.json',
    'package-lock.json',
    'vite.config.ts',
    'svelte.config.js',
    'tsconfig.json',
    'components.json',
    '.prettierrc.json',
    'eslint.config.js',
    'THIRD_PARTY_NOTICES.md',
    'handlers/sessions',
    'handlers/registrations',
    'handlers/passwordresetlinks',
    'handlers/passwordresets',
    'handlers/dashboard',
    'handlers/profile',
    'handlers/profilephotos',
    'handlers/passwords',
    'handlers/passwordconfirmations',
    'handlers/browsersessions',
    'handlers/account',
    'actions/users.go',
    'database/migrations/2026_12_16_000000_add_profile_photo_path_to_users_table.go',
    'tests/feature/auth_test.go',
    'tests/feature/profile_test.go',
    'tests/integration/browser_sessions_test.go',
    'tests/feature/dashboard_test.go',
    'tests/feature/assets_test.go',
    ...FRONTEND_SKILLS.map((skill) => `.agents/skills/${skill}`),
];

// Files that exist only for one feature (see FEATURES in options.js).
// Code shared with other files uses @lgs-if markers instead.
const VERIFICATION_ONLY = [
    'handlers/emailverification',
    'handlers/verifiedemails',
    'tests/feature/email_verification_test.go',
    'resources/js/pages/auth/verify-email.svelte',
    'resources/js/pages/auth/verify-email.tsx',
    'resources/js/modules/email-verification',
];

const TWO_FACTOR_ONLY = [
    'support/twofactor',
    'handlers/twofactor',
    'handlers/confirmedtwofactor',
    'handlers/recoverycodes',
    'handlers/twofactorchallenges',
    'database/migrations/2026_12_16_000001_add_two_factor_columns_to_users_table.go',
    'tests/feature/two_factor_test.go',
    'resources/js/pages/auth/two-factor-challenge.svelte',
    'resources/js/pages/auth/two-factor-challenge.tsx',
    'resources/js/modules/two-factor',
];

const API_TOKENS_ONLY = [
    'handlers/apitokens',
    'tests/feature/api_tokens_test.go',
    'resources/js/pages/api-tokens',
    'resources/js/modules/api-tokens',
];

const TERMS_ONLY = [
    'handlers/terms',
    'handlers/privacypolicy',
    'resources/markdown',
    'resources/js/pages/legal',
    'resources/js/modules/legal',
];

const AI_ONLY = [
    'agents',
    'actions/assistant.go',
    'handlers/assistant',
    'services/ai.go',
    'tests/feature/assistant_test.go',
    'resources/js/pages/assistant',
    'resources/js/modules/assistant',
    '.agents/skills/ai-sdk',
];

// Files that exist only for a test tool (see TESTING in options.js). Its npm
// scripts and packages go in generate.js.
const VITEST_ONLY = [
    'vitest.config.ts',
    'resources/js/lib/form.svelte.test.ts',
    'resources/js/lib/form.test.ts',
    'resources/js/modules/auth/login-form.test.ts',
    'resources/js/modules/auth/login-form.test.tsx',
    'resources/js/modules/assistant/stream.test.ts',
];

const PLAYWRIGHT_ONLY = ['playwright.config.ts', 'tests/e2e'];

export function removals(flags) {
    const paths = [...MAINTAINER_ONLY];
    if (!flags.dashboard) paths.push(...DASHBOARD_ONLY);
    if (flags.api) paths.push(...FRONTEND);
    if (flags.react || flags.views) paths.push(...SVELTE_ONLY);
    if (!flags.verification) paths.push(...VERIFICATION_ONLY);
    if (!flags['two-factor']) paths.push(...TWO_FACTOR_ONLY);
    if (!flags['api-tokens']) paths.push(...API_TOKENS_ONLY);
    if (!flags.terms) paths.push(...TERMS_ONLY);
    if (!flags.ai) paths.push(...AI_ONLY);
    if (!flags.vitest) paths.push(...VITEST_ONLY);
    if (!flags.playwright) paths.push(...PLAYWRIGHT_ONLY);
    if (!flags.mongo) paths.push('services/mongodb', 'tests/integration/mongo_test.go');
    if (!flags.redis) paths.push('tests/integration/redis_test.go');
    return paths;
}

export function isRemoved(file, paths) {
    return paths.some((path) => file === path || file.startsWith(`${path}/`));
}
