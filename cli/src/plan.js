// What each choice removes from the template. Paths are relative to the
// project root; a directory removes everything under it.

const MAINTAINER_ONLY = ['cli', 'site', '.github/workflows/cli.yml', '.github/workflows/cli-publish.yml', '.github/workflows/site.yml'];

const DASHBOARD_ONLY = [
    'handlers/users_handler.go',
    'handlers/user_access_levels_handler.go',
    'handlers/sidebar_menus_handler.go',
    'models/sidebar_menu.go',
    'models/user_access_level.go',
    'repositories',
    'usecases',
    'database/factories/sidebar_menu.go',
    'database/factories/user_access_level.go',
    'database/migrations/2026_12_03_123220_create_user_access_levels_table.go',
    'database/migrations/2026_12_03_123225_add_user_access_level_id_to_users_table.go',
    'database/migrations/2026_12_03_125228_create_sidebar_menus_table.go',
    'database/migrations/2026_12_03_125237_create_sidebar_menu_user_access_level_table.go',
    'resources/js/pages/Users',
    'resources/js/pages/SidebarMenus',
    'resources/js/pages/UserAccessLevels',
    'resources/js/components/ConfirmDeleteDialog.svelte',
    'resources/js/components/Pagination.svelte',
    'tests/feature/users_test.go',
    'tests/feature/sidebar_menu_test.go',
    'tests/feature/user_access_level_test.go',
];

export const FRONTEND_SKILLS = ['inertia-frontend', 'shadcn-svelte', 'svelte-code-writer', 'svelte-core-bestpractices'];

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
    'handlers/auth_handler.go',
    'handlers/dashboard_handler.go',
    'tests/feature/auth_test.go',
    'tests/feature/dashboard_test.go',
    'tests/feature/assets_test.go',
    ...FRONTEND_SKILLS.map((skill) => `.agents/skills/${skill}`),
];

export function removals(flags) {
    const paths = [...MAINTAINER_ONLY];
    if (!flags.dashboard) paths.push(...DASHBOARD_ONLY);
    if (flags.api) paths.push(...FRONTEND);
    if (!flags.mongo) paths.push('services/mongodb', 'tests/integration/mongo_test.go');
    if (!flags.redis) paths.push('tests/integration/redis_test.go');
    return paths;
}

export function isRemoved(file, paths) {
    return paths.some((path) => file === path || file.startsWith(`${path}/`));
}
