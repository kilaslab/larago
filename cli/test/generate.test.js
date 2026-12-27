import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { pruneLockfile } from '../src/files.js';
import { generate } from '../src/generate.js';
import { normalize } from '../src/options.js';
import { agentPrompt, commandFor } from '../src/prompt.js';
import { verifyCommands } from '../src/steps.js';

function make(choices) {
    const root = mkdtempSync(join(tmpdir(), 'lgs-gen-'));
    const target = join(root, 'acme');
    generate({ target, opts: normalize(choices), name: 'acme' });
    const read = (file) => readFileSync(join(target, file), 'utf8');
    const has = (file) => existsSync(join(target, file));
    return { root: target, read, has, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('dashboard keeps the admin screens and drops maintainer files', () => {
    const app = make({ template: 'dashboard', databases: ['sqlite'], theme: 'ocean' });
    try {
        assert.ok(app.has('resources/js/pages/users/index.svelte'));
        for (const dir of ['handlers/users', 'handlers/useraccesslevels', 'handlers/sidebarmenus', 'handlers/sidebarmenuorder']) assert.ok(app.has(dir), dir);
        assert.ok(app.has('actions/sidebarmenus.go'));
        assert.match(app.read('bootstrap/app.go'), /actions\.ActiveSidebarMenus/);
        assert.ok(!app.has('cli'));
        assert.ok(app.has('.github/workflows/ci.yml'));
        for (const workflow of ['cli.yml', 'cli-publish.yml', 'site.yml', 'screenshots.yml']) assert.ok(!app.has(`.github/workflows/${workflow}`), workflow);
        assert.ok(!app.has('compose.yaml'));
        assert.ok(!app.has('services/mongodb'));
        assert.match(app.read('resources/css/app.css'), /themes\/ocean\.css/);
        assert.match(app.read('bootstrap/app.go'), /sqlite\.Driver/);
        assert.doesNotMatch(app.read('bootstrap/app.go'), /postgres\.Driver|mysql\.Driver|db\/postgres|@lgs/);
        assert.match(app.read('package.json'), /"name": "acme"/);
    } finally {
        app.done();
    }
});

test('barebone drops the admin screens and swaps the dashboard page', () => {
    const app = make({ template: 'barebone', databases: ['mysql', 'mongo'] });
    try {
        assert.ok(!app.has('resources/js/pages/users'));
        assert.ok(!app.has('resources/js/modules/users'));
        for (const dir of ['handlers/users', 'handlers/useraccesslevels', 'handlers/sidebarmenus', 'handlers/sidebarmenuorder']) assert.ok(!app.has(dir), dir);
        assert.ok(!app.has('actions/sidebarmenus.go'));
        assert.ok(app.has('actions/users.go'));
        assert.doesNotMatch(app.read('bootstrap/app.go'), /actions/);
        assert.ok(!app.has('models/user_access_level.go'));
        assert.match(app.read('resources/js/modules/dashboard/dashboard-overview.svelte'), /EmptyState/);
        assert.doesNotMatch(app.read('models/user.go'), /UserAccessLevel/);
        assert.ok(app.has('services/mongodb/mongodb.go'));
        assert.match(app.read('.env.example'), /^DATABASE_URL=mysql:\/\//m);
        assert.match(app.read('.env.example'), /^MONGO_URL=mongodb:/m);
        assert.match(app.read('compose.yaml'), /mysql:8\.4[\s\S]*mongo:8/);
    } finally {
        app.done();
    }
});

test('api drops the frontend and keeps token auth', () => {
    const app = make({ template: 'api', databases: ['postgres', 'redis'] });
    try {
        assert.ok(!app.has('package.json'));
        assert.ok(!app.has('resources/js'));
        assert.ok(!app.has('.agents/skills/svelte-code-writer'));
        assert.deepEqual(readdirSync(join(app.root, 'handlers')).sort(), ['apiregistrations', 'apisessions', 'currentuser']);
        assert.ok(app.has('support/apitokens/apitokens.go'));
        assert.ok(!app.has('actions'));
        assert.match(app.read('routes/web.go'), /"api": "\/api"/);
        assert.doesNotMatch(app.read('skills-lock.json'), /svelte/);
        assert.doesNotMatch(app.read('Dockerfile'), /npm/);
        assert.doesNotMatch(app.read('.github/workflows/ci.yml'), /npm/);
        assert.match(app.read('.env.example'), /^SESSION_DRIVER=redis$/m);
        assert.doesNotMatch(app.read('.env.example'), /MONGO_URL/);
        assert.doesNotMatch(app.read('README.md'), /npm|@lgs/);
    } finally {
        app.done();
    }
});

test('the agent prompt carries the exact command', () => {
    const opts = normalize({ template: 'barebone', databases: ['postgres'], theme: 'mono' });
    assert.equal(commandFor(opts, 'acme'), 'npx create-larago@latest acme --template barebone --db postgres --theme mono --yes');
    assert.match(agentPrompt(opts, 'acme'), /--template barebone --db postgres --theme mono --yes/);
    assert.match(agentPrompt(opts, 'acme'), /npm run check and npm run build/);
    assert.match(agentPrompt(null), /Ask me these eight questions/);
});

test('the command carries --frontend react', () => {
    const opts = normalize({ template: 'dashboard', frontend: 'react', databases: ['postgres'] });
    assert.equal(commandFor(opts, 'acme'), 'npx create-larago@latest acme --template dashboard --db postgres --frontend react --theme loopo --yes');
    assert.doesNotMatch(commandFor(normalize({ template: 'api', frontend: 'react' }), 'acme'), /frontend/);
});

test('react dashboard swaps the Svelte frontend for the React one', () => {
    const app = make({ template: 'dashboard', frontend: 'react', databases: ['sqlite'], theme: 'grape' });
    try {
        for (const file of ['resources/js/app.tsx', 'resources/js/pages/users/index.tsx', 'resources/js/components/pagination.tsx', 'resources/js/lib/form.ts']) {
            assert.ok(app.has(file), file);
        }
        assert.ok(!app.has('resources/js/app.ts'));
        assert.ok(!app.has('svelte.config.js'));
        assert.ok(!app.has('frontends'));
        assert.ok(!app.has('.agents/skills/svelte-code-writer'));
        assert.ok(!app.has('.agents/skills/shadcn-svelte'));
        assert.ok(app.has('.agents/skills/shadcn/SKILL.md'));
        assert.match(app.read('.agents/skills/inertia-frontend/SKILL.md'), /React 19/);
        assert.doesNotMatch(app.read('skills-lock.json'), /svelte/);
        assert.match(app.read('package.json'), /"react":[\s\S]*"name": "acme"|"name": "acme"[\s\S]*"react":/);
        assert.doesNotMatch(app.read('package.json'), /svelte/);
        assert.doesNotMatch(app.read('resources/css/app.css'), /shadcn-svelte/);
        assert.match(app.read('resources/css/app.css'), /themes\/grape\.css/);
        assert.match(app.read('resources/views/app.html'), /viteReactRefresh/);
        assert.match(app.read('tests/feature/assets_test.go'), /auth\/login\.tsx/);
        assert.match(app.read('resources/js/layouts/app-layout.tsx'), /Sidebar Menus/);
        assert.match(app.read('AGENTS.md'), /React 19/);
        assert.doesNotMatch(app.read('AGENTS.md'), /svelte/i);
        assert.match(app.read('README.md'), /\| Frontend \| React 19/);
    } finally {
        app.done();
    }
});

test('react barebone gets the React empty dashboard', () => {
    const app = make({ template: 'barebone', frontend: 'react', databases: ['sqlite'] });
    try {
        assert.match(app.read('resources/js/modules/dashboard/dashboard-overview.tsx'), /EmptyState/);
        assert.ok(!app.has('resources/js/modules/dashboard/dashboard-overview.svelte'));
        assert.ok(!app.has('resources/js/pages/users'));
        assert.ok(!app.has('resources/js/components/confirm-delete-dialog.tsx'));
        assert.doesNotMatch(app.read('resources/js/layouts/app-layout.tsx'), /Sidebar Menus|@lgs/);
    } finally {
        app.done();
    }
});

test('commands follow the picked package manager', () => {
    const opts = normalize({ template: 'dashboard', databases: ['sqlite'], packageManager: 'pnpm' });
    assert.equal(commandFor(opts, 'acme'), 'pnpm dlx create-larago@latest acme --template dashboard --db sqlite --theme loopo --pm pnpm --yes');
    assert.match(agentPrompt(opts, 'acme'), /pnpm run check and pnpm run build/);
    const bun = normalize({ template: 'barebone', packageManager: 'bun' });
    assert.match(commandFor(bun, 'acme'), /^bunx create-larago@latest .* --pm bun --yes$/);
    // The api template has no frontend, so the package manager plays no part.
    const api = normalize({ template: 'api', packageManager: 'bun' });
    assert.equal(commandFor(api, 'acme'), 'npx create-larago@latest acme --template api --db sqlite --yes');
});

// Files that mention the package manager in a generated UI project.
const PM_FILES = ['package.json', 'eslint.config.js', 'README.md', 'AGENTS.md', 'docs/installation.md', 'Dockerfile', '.github/workflows/ci.yml', 'playwright.config.ts', '.agents/skills/inertia-frontend/SKILL.md', '.agents/skills/svelte-code-writer/SKILL.md'];
const REACT_PM_FILES = ['package.json', 'README.md', 'AGENTS.md', 'Dockerfile', '.agents/skills/inertia-frontend/SKILL.md', '.agents/skills/shadcn/SKILL.md'];

for (const [pm, lockfile] of [['pnpm', 'pnpm-lock.yaml'], ['bun', 'bun.lock']]) {
    test(`${pm} projects use ${pm} everywhere`, () => {
        const app = make({ template: 'dashboard', databases: ['sqlite'], packageManager: pm });
        try {
            for (const file of PM_FILES) {
                assert.doesNotMatch(app.read(file), /\bnpm (run|ci|create)\b|\bnpm install(?! -g pnpm)|\bnpx\b|package-lock/, file);
            }
            const pkg = JSON.parse(app.read('package.json'));
            assert.match(pkg.scripts.dev, new RegExp(`"${pm} run dev:server"`));
            assert.match(pkg.scripts.check, new RegExp(`^${pm} run types:check`));
            const docker = app.read('Dockerfile');
            assert.match(docker, new RegExp(`COPY package\\.json ${lockfile.replace('.', '\\.')} \\./`));
            assert.match(docker, new RegExp(`RUN ${pm} install --frozen-lockfile`));
            assert.match(docker, new RegExp(`${pm} run build`));
            const ci = app.read('.github/workflows/ci.yml');
            assert.match(ci, new RegExp(`- run: ${pm} install --frozen-lockfile`));
            assert.match(ci, new RegExp(`- run: ${pm} run check`));
            assert.match(ci, pm === 'pnpm' ? /pnpm\/action-setup@v4[\s\S]*cache: pnpm/ : /oven-sh\/setup-bun@v2/);
            assert.match(ci, new RegExp(`- run: ${pm} run test\n`));
            assert.match(ci, new RegExp(`- run: ${pm === 'pnpm' ? 'pnpm exec' : 'bunx'} playwright install --with-deps chromium`));
            // Both jobs set up the package manager.
            assert.equal(ci.match(pm === 'pnpm' ? /pnpm\/action-setup@v4/g : /oven-sh\/setup-bun@v2/g).length, 2);
            assert.doesNotMatch(ci, /npm test|cache: npm/);
            assert.match(app.read('playwright.config.ts'), new RegExp(`command: '${pm} run build:ssr && node bootstrap/ssr/app.js'`));
            assert.match(app.read('docs/installation.md'), new RegExp(`\\| ${pm === 'pnpm' ? 'pnpm' : 'Bun'} \\|`));
            // The lockfile is converted at install time, so the template's npm one is still here.
            assert.ok(app.has('package-lock.json'));
        } finally {
            app.done();
        }
    });
}

test('react projects use pnpm everywhere too', () => {
    const app = make({ template: 'dashboard', frontend: 'react', databases: ['sqlite'], packageManager: 'pnpm' });
    try {
        for (const file of REACT_PM_FILES) {
            assert.doesNotMatch(app.read(file), /\bnpm (run|ci|create)\b|\bnpm install(?! -g pnpm)|\bnpx\b|package-lock/, file);
        }
    } finally {
        app.done();
    }
});

test('npm projects keep the template as it is', () => {
    const app = make({ template: 'barebone', databases: ['sqlite'] });
    try {
        assert.match(app.read('Dockerfile'), /RUN npm ci/);
        assert.match(app.read('.github/workflows/ci.yml'), /cache: npm/);
        assert.doesNotMatch(app.read('.github/workflows/ci.yml'), /pnpm|setup-bun|bun (install|run)/);
        assert.match(JSON.parse(app.read('package.json')).scripts.dev, /"npm run dev:server"/);
    } finally {
        app.done();
    }
});

test('UI templates lint and format with ESLint + Prettier', () => {
    const app = make({ template: 'dashboard' });
    try {
        const pkg = JSON.parse(app.read('package.json'));
        assert.ok(app.has('eslint.config.js') && app.has('.prettierrc.json'));
        assert.ok(pkg.devDependencies['eslint-plugin-svelte'] && pkg.devDependencies['prettier-plugin-svelte']);
        assert.equal(pkg.scripts.lint, 'eslint .');
        assert.match(app.read('AGENTS.md'), /svelte-check \+ ESLint \+ Prettier/);
    } finally {
        app.done();
    }
});

test('the api template has no ESLint or Prettier', () => {
    const app = make({ template: 'api' });
    try {
        assert.ok(!app.has('eslint.config.js') && !app.has('.prettierrc.json'));
    } finally {
        app.done();
    }
});

// Every file of a generated project, for checks that span the whole tree.
function allFiles(root, dir = '') {
    return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
        const path = dir ? `${dir}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return entry.name === '.agents' ? [] : allFiles(root, path);
        return [path];
    });
}

test('UI templates get the profile page, without verification by default', () => {
    const app = make({ template: 'dashboard' });
    try {
        for (const file of [
            'resources/js/pages/profile/show.svelte',
            'resources/js/modules/profile/browser-sessions.svelte',
            'resources/js/components/user-avatar.svelte',
            'handlers/profile/profile.go',
            'handlers/profilephotos/profilephotos.go',
            'handlers/browsersessions/browsersessions.go',
            'handlers/passwordconfirmations/passwordconfirmations.go',
            'tests/feature/profile_test.go',
            'tests/integration/browser_sessions_test.go',
        ]) {
            assert.ok(app.has(file), file);
        }
        assert.ok(!app.has('resources/js/pages/auth/change-password.svelte'));
        assert.ok(!app.has('resources/js/pages/auth/verify-email.svelte'));
        assert.ok(!app.has('handlers/emailverification'));
        assert.ok(!app.has('handlers/verifiedemails'));
        assert.ok(!app.has('tests/feature/email_verification_test.go'));
        assert.match(app.read('routes/web.go'), /"\/user\/profile"/);
        assert.match(app.read('resources/js/layouts/app-layout.svelte'), /\/user\/profile/);

        // Only the users table's email_verified_at column and what reads it
        // may mention verification when the feature is off.
        const allowed = /email_verified_at|EmailVerifiedAt|Unverified|Verified|verified|verifying the app|Verify changes with real tests/;
        for (const file of allFiles(app.root)) {
            for (const line of app.read(file).split('\n')) {
                if (/verif/i.test(line)) assert.match(line, allowed, `${file}: ${line.trim()}`);
            }
        }
        assert.doesNotMatch(app.read('routes/web.go'), /RequireVerifiedEmail|email\/verify/);
        assert.doesNotMatch(app.read('models/user.go'), /HasVerifiedEmail/);
        assert.doesNotMatch(app.read('resources/js/modules/profile/update-profile-information-form.svelte'), /verification-notification/);
    } finally {
        app.done();
    }
});

test('the verification feature adds its pages, routes and tests', () => {
    const app = make({ template: 'dashboard', features: ['verification'] });
    try {
        assert.ok(app.has('resources/js/pages/auth/verify-email.svelte'));
        assert.ok(!app.has('resources/js/pages/auth/verify-email.tsx'));
        assert.ok(app.has('handlers/emailverification/emailverification.go'));
        assert.ok(app.has('handlers/verifiedemails/verifiedemails.go'));
        assert.ok(app.has('tests/feature/email_verification_test.go'));
        assert.match(app.read('routes/web.go'), /auth\.RequireVerifiedEmail\{\}/);
        assert.match(app.read('routes/web.go'), /verification\.verify/);
        assert.match(app.read('models/user.go'), /func \(u User\) HasVerifiedEmail\(\) bool/);
        assert.match(app.read('handlers/registrations/registrations.go'), /auth\.SendVerificationLink/);
        assert.match(app.read('resources/js/modules/profile/update-profile-information-form.svelte'), /verification-notification/);
        assert.match(app.read('README.md'), /\| Features \| Email verification \|/);
    } finally {
        app.done();
    }
});

test('react barebone gets the React profile and verification pages', () => {
    const app = make({ template: 'barebone', frontend: 'react', features: ['verification'] });
    try {
        assert.ok(app.has('resources/js/pages/profile/show.tsx'));
        assert.ok(app.has('resources/js/pages/auth/verify-email.tsx'));
        assert.ok(!app.has('resources/js/pages/auth/verify-email.svelte'));
        assert.ok(!app.has('resources/js/pages/auth/change-password.tsx'));
        assert.match(app.read('resources/js/modules/profile/update-profile-information-form.tsx'), /^import \{ Link \} from '@inertiajs\/react';$/m);
        assert.match(app.read('resources/js/modules/profile/update-profile-information-form.tsx'), /verification-notification/);
    } finally {
        app.done();
    }

    const off = make({ template: 'barebone', frontend: 'react' });
    try {
        assert.ok(!off.has('resources/js/pages/auth/verify-email.tsx'));
        const form = off.read('resources/js/modules/profile/update-profile-information-form.tsx');
        assert.doesNotMatch(form, /Link|verification|@lgs/);
    } finally {
        off.done();
    }
});

test('the two-factor feature adds its pages, routes, columns and tests', () => {
    const app = make({ template: 'dashboard', features: ['two-factor'] });
    try {
        for (const file of [
            'support/twofactor/twofactor.go',
            'support/twofactor/login.go',
            'handlers/twofactor/twofactor.go',
            'handlers/confirmedtwofactor/confirmedtwofactor.go',
            'handlers/recoverycodes/recoverycodes.go',
            'handlers/twofactorchallenges/twofactorchallenges.go',
            'tests/feature/two_factor_test.go',
            'database/migrations/2026_12_16_000001_add_two_factor_columns_to_users_table.go',
            'resources/js/pages/auth/two-factor-challenge.svelte',
            'resources/js/modules/two-factor/two-factor-settings.svelte',
        ]) {
            assert.ok(app.has(file), file);
        }
        assert.ok(!app.has('resources/js/pages/auth/two-factor-challenge.tsx'));
        assert.match(app.read('routes/web.go'), /two-factor-challenge/);
        assert.match(app.read('handlers/sessions/sessions.go'), /twofactor\.StartLogin/);
        assert.match(app.read('handlers/apisessions/apisessions.go'), /twofactor\.VerifySecondFactor/);
        assert.match(app.read('models/user.go'), /TwoFactorSecret/);
        assert.match(app.read('resources/js/pages/profile/show.svelte'), /twoFactor=\{props\.twoFactor\}/);
        assert.match(app.read('README.md'), /Two-factor authentication is on/);
    } finally {
        app.done();
    }

    for (const frontend of ['svelte', 'react']) {
        const off = make({ template: 'dashboard', frontend });
        try {
            assert.ok(!off.has('support/twofactor'));
            for (const dir of ['handlers/twofactor', 'handlers/confirmedtwofactor', 'handlers/recoverycodes', 'handlers/twofactorchallenges']) assert.ok(!off.has(dir), dir);
            assert.doesNotMatch(off.read('database/migrations/migrations.go'), /TwoFactor/);
            for (const file of allFiles(off.root)) {
                assert.doesNotMatch(off.read(file), /two-factor|TwoFactor|twoFactor|twofactor/i, file);
            }
        } finally {
            off.done();
        }
    }
});

test('the ai feature adds the assistant, and nothing of it stays without it', () => {
    for (const frontend of ['svelte', 'react']) {
        const app = make({ template: 'dashboard', frontend, features: ['ai'], testing: ['playwright'] });
        try {
            for (const file of [
                'agents/assistant.go',
                'services/ai.go',
                'handlers/assistant/assistant.go',
                'tests/feature/assistant_test.go',
                `resources/js/pages/assistant/index.${frontend === 'react' ? 'tsx' : 'svelte'}`,
                'resources/js/modules/assistant/stream.ts',
                '.agents/skills/ai-sdk/SKILL.md',
            ]) {
                assert.ok(app.has(file), file);
            }
            assert.ok(!app.has('resources/js/modules/assistant/stream.test.ts'));
            assert.match(app.read('.env.example'), /^AI_PROVIDER=openrouter\nOPENROUTER_API_KEY=\nOPENROUTER_MODEL=openrouter\/free$/m);
            assert.match(app.read('database/migrations/migrations.go'), /ai\.CreateTables/);
            assert.match(app.read('handlers/account/account.go'), /actions\.DeleteAssistantChats/);
            assert.match(app.read('handlers/users/users.go'), /actions\.DeleteAssistantChats/);
        } finally {
            app.done();
        }
    }

    for (const template of ['dashboard', 'barebone', 'views', 'api']) {
        const off = make({ template });
        try {
            for (const path of ['agents', 'actions/assistant.go', '.agents/skills/ai-sdk']) assert.ok(!off.has(path), path);
            for (const file of allFiles(off.root)) {
                if (file.startsWith('.agents/')) continue;
                assert.doesNotMatch(off.read(file), /OPENROUTER|DeleteAssistantChats|\/assistant\b|ai\.CreateTables|sparkles/, file);
            }
        } finally {
            off.done();
        }
    }
});

test('the api-tokens feature adds the tokens page, and abilities work without it', () => {
    for (const frontend of ['svelte', 'react']) {
        const app = make({ template: 'dashboard', frontend, features: ['api-tokens'] });
        try {
            assert.ok(app.has('handlers/apitokens/apitokens.go'));
            assert.ok(app.has('tests/feature/api_tokens_test.go'));
            assert.ok(app.has(`resources/js/pages/api-tokens/index.${frontend === 'react' ? 'tsx' : 'svelte'}`));
            assert.match(app.read('routes/web.go'), /api-tokens\.store/);
            assert.match(app.read(`resources/js/layouts/app-layout.${frontend === 'react' ? 'tsx' : 'svelte'}`), /KeyRound/);
        } finally {
            app.done();
        }

        const off = make({ template: 'dashboard', frontend });
        try {
            assert.ok(!off.has('handlers/apitokens'));
            assert.ok(off.has('support/apitokens/apitokens.go'));
            assert.ok(!off.has('resources/js/pages/api-tokens'));
            assert.ok(!off.has('resources/js/modules/api-tokens'));
            assert.doesNotMatch(off.read('routes/web.go'), /apiToken|api-tokens/);
            assert.doesNotMatch(off.read(`resources/js/layouts/app-layout.${frontend === 'react' ? 'tsx' : 'svelte'}`), /KeyRound/);
            assert.doesNotMatch(off.read('resources/js/types/user.ts'), /ApiToken/);
            assert.match(off.read('routes/api.go'), /apitokens\.Require\("read"\)/);
            assert.ok(off.has('database/migrations/2026_12_16_000002_add_abilities_to_personal_access_tokens_table.go'));
        } finally {
            off.done();
        }
    }
});

test('the terms feature adds the legal pages and the sign-up checkbox', () => {
    for (const frontend of ['svelte', 'react']) {
        const ext = frontend === 'react' ? 'tsx' : 'svelte';
        const app = make({ template: 'barebone', frontend, features: ['terms'] });
        try {
            for (const file of ['handlers/terms/terms.go', 'handlers/privacypolicy/privacypolicy.go', 'resources/markdown/terms.md', 'resources/markdown/policy.md', `resources/js/pages/legal/show.${ext}`, `resources/js/modules/legal/legal-document.${ext}`]) {
                assert.ok(app.has(file), file);
            }
            assert.match(app.read('routes/web.go'), /terms\.show/);
            assert.match(app.read('resources/resources.go'), /go:embed markdown/);
            assert.match(app.read('handlers/registrations/registrations.go'), /rule\.Accepted/);
            assert.match(app.read('handlers/apiregistrations/apiregistrations.go'), /rule\.Accepted/);
            assert.match(app.read(`resources/js/modules/auth/register-form.${ext}`), /terms-of-service/);
            assert.match(app.read('resources/js/modules/auth/register.schema.ts'), /terms:/);
            assert.match(app.read('README.md'), /Terms and privacy are on/);
        } finally {
            app.done();
        }

        const off = make({ template: 'barebone', frontend });
        try {
            assert.ok(!off.has('resources/markdown'));
            assert.ok(!off.has('handlers/terms'));
            assert.ok(!off.has('handlers/privacypolicy'));
            assert.ok(!off.has('resources/js/modules/legal'));
            for (const file of allFiles(off.root)) {
                assert.doesNotMatch(off.read(file), /terms-of-service|termsMessage|Controller|go:embed markdown/, file);
            }
        } finally {
            off.done();
        }
    }
});

test('the api template has no account pages', () => {
    const app = make({ template: 'api', features: ['verification'] });
    try {
        for (const file of ['handlers/profile', 'handlers/passwordconfirmations', 'handlers/emailverification', 'actions/users.go', 'tests/feature/profile_test.go', 'tests/integration/browser_sessions_test.go']) {
            assert.ok(!app.has(file), file);
        }
        assert.ok(!app.has('database/migrations/2026_12_16_000000_add_profile_photo_path_to_users_table.go'));
        assert.doesNotMatch(app.read('database/migrations/migrations.go'), /ProfilePhoto/);
        assert.doesNotMatch(app.read('models/user.go'), /ProfilePhoto|storage|HasVerifiedEmail|TwoFactor/);
        assert.doesNotMatch(app.read('handlers/apisessions/apisessions.go'), /twofactor|TwoFactor|@lgs/);
        assert.ok(!app.has('support/twofactor'));
    } finally {
        app.done();
    }
});

test('the command and prompt carry the features', () => {
    const opts = normalize({ template: 'dashboard', frontend: 'react', features: ['verification'] });
    assert.equal(commandFor(opts, 'acme'), 'npx create-larago@latest acme --template dashboard --db sqlite --frontend react --theme loopo --features verification --yes');
    assert.match(agentPrompt(opts, 'acme'), /--features verification --yes/);
    assert.doesNotMatch(commandFor(normalize({}), 'acme'), /features/);
    assert.doesNotMatch(commandFor(normalize({ template: 'api', features: ['verification'] }), 'acme'), /features/);
    assert.match(agentPrompt(null), /6\. Features for dashboard and barebone, any mix or none: verification \(/);
    assert.match(agentPrompt(null), /--features <list>/);
});

test('the command and prompt carry the testing tools', () => {
    assert.doesNotMatch(commandFor(normalize({}), 'acme'), /testing/);
    assert.match(commandFor(normalize({ testing: ['vitest'] }), 'acme'), / --testing vitest --yes$/);
    assert.match(commandFor(normalize({ features: ['verification'], testing: [] }), 'acme'), / --features verification --testing none --yes$/);
    assert.doesNotMatch(commandFor(normalize({ template: 'api', testing: ['vitest'] }), 'acme'), /testing/);
    assert.match(agentPrompt(null), /7\. Testing for dashboard and barebone, any mix or none: vitest \(/);
    assert.match(agentPrompt(null), /8\. Package manager/);
    assert.match(agentPrompt(null), /--testing <list>/);
});

// Lockfile package names, for checks on what pruning kept.
const lockNames = (lock) => Object.keys(JSON.parse(lock).packages);

test('the testing tools come with their files, scripts, packages and CI steps', () => {
    for (const frontend of ['svelte', 'react']) {
        const app = make({ template: 'dashboard', frontend });
        try {
            const pkg = JSON.parse(app.read('package.json'));
            assert.equal(pkg.scripts.test, 'vitest run');
            assert.equal(pkg.scripts['test:e2e'], 'playwright test');
            assert.ok(pkg.devDependencies.vitest && pkg.devDependencies['@playwright/test'] && pkg.devDependencies[`@testing-library/${frontend}`]);
            const ext = frontend === 'react' ? 'tsx' : 'ts';
            for (const file of ['vitest.config.ts', `resources/js/modules/auth/login-form.test.${ext}`, 'playwright.config.ts', 'tests/e2e/auth.spec.ts']) {
                assert.ok(app.has(file), file);
            }
            assert.ok(app.has(frontend === 'react' ? 'resources/js/lib/form.test.ts' : 'resources/js/lib/form.svelte.test.ts'));
            if (frontend === 'react') assert.match(app.read('vitest.config.ts'), /plugin-react/);
            const ci = app.read('.github/workflows/ci.yml');
            assert.match(ci, /- run: npm test\n/);
            assert.match(ci, /e2e:[\s\S]*npx playwright install --with-deps chromium[\s\S]*npm run test:e2e/);
            assert.match(app.read('.gitignore'), /^\/test-results\/$/m);
            assert.match(app.read('AGENTS.md'), /`npm test`[\s\S]*`npm run test:e2e`/);
            assert.match(app.read('README.md'), /\| Testing \| Vitest, Playwright \|/);
            // Sign-up ends on the dashboard without email verification.
            const spec = app.read('tests/e2e/auth.spec.ts');
            assert.match(spec, /reaches the dashboard/);
            assert.doesNotMatch(spec, /test\.skip|verif/i);
        } finally {
            app.done();
        }
    }

    const verifying = make({ template: 'barebone', features: ['verification'], testing: ['playwright'] });
    try {
        const spec = verifying.read('tests/e2e/auth.spec.ts');
        assert.match(spec, /verify-email notice/);
        assert.doesNotMatch(spec, /reaches the dashboard|test\.skip/);
        assert.ok(!verifying.has('vitest.config.ts'));
    } finally {
        verifying.done();
    }

    const none = make({ template: 'barebone', testing: [] });
    try {
        const pkg = JSON.parse(none.read('package.json'));
        assert.equal(pkg.scripts.test, undefined);
        assert.equal(pkg.scripts['test:e2e'], undefined);
        for (const name of ['vitest', 'jsdom', '@testing-library/svelte', '@playwright/test']) assert.equal(pkg.devDependencies[name], undefined, name);
        for (const file of ['vitest.config.ts', 'playwright.config.ts', 'tests/e2e', 'resources/js/lib/form.svelte.test.ts', 'resources/js/modules/auth/login-form.test.ts']) {
            assert.ok(!none.has(file), file);
        }
        const names = lockNames(none.read('package-lock.json'));
        for (const name of ['vitest', 'jsdom', '@testing-library/dom', 'playwright', '@playwright/test']) assert.ok(!names.includes(`node_modules/${name}`), name);
        assert.ok(names.includes('node_modules/vite'));
        for (const file of allFiles(none.root)) assert.doesNotMatch(none.read(file), /vitest|playwright|test:e2e|test-results/i, file);
    } finally {
        none.done();
    }

    const vitest = make({ template: 'barebone', frontend: 'react', testing: ['vitest'] });
    try {
        const pkg = JSON.parse(vitest.read('package.json'));
        assert.equal(pkg.scripts['test:e2e'], undefined);
        assert.equal(pkg.devDependencies['@playwright/test'], undefined);
        assert.ok(pkg.devDependencies['@testing-library/dom']);
        assert.ok(!lockNames(vitest.read('package-lock.json')).includes('node_modules/playwright'));
        assert.ok(vitest.has('resources/js/modules/auth/login-form.test.tsx'));
        assert.match(vitest.read('bootstrap/app.go'), /sqlite\.Driver/);
    } finally {
        vitest.done();
    }

    // The e2e tests run on SQLite, so Playwright keeps its driver in a PostgreSQL-only project.
    const postgres = make({ template: 'barebone', databases: ['postgres'], testing: ['playwright'] });
    try {
        assert.match(postgres.read('bootstrap/app.go'), /sqlite\.Driver/);
        assert.match(postgres.read('.env.example'), /^DATABASE_URL=postgres:/m);
    } finally {
        postgres.done();
    }
    const postgresNoE2e = make({ template: 'barebone', databases: ['postgres'], testing: ['vitest'] });
    try {
        assert.doesNotMatch(postgresNoE2e.read('bootstrap/app.go'), /sqlite\.Driver|db\/sqlite/);
    } finally {
        postgresNoE2e.done();
    }

    const api = make({ template: 'api', testing: ['vitest', 'playwright'] });
    try {
        for (const file of ['vitest.config.ts', 'playwright.config.ts', 'tests/e2e']) assert.ok(!api.has(file), file);
        assert.doesNotMatch(api.read('.github/workflows/ci.yml'), /e2e|npm/);
        assert.doesNotMatch(api.read('.gitignore'), /test-results/);
    } finally {
        api.done();
    }
});

test('pruneLockfile drops packages that nothing else needs', () => {
    const lock = {
        name: 'app',
        lockfileVersion: 3,
        packages: {
            '': { devDependencies: { vite: '^8', vitest: '^5' } },
            'node_modules/vite': { version: '8.0.0', dependencies: { shared: '^1' }, peerDependencies: { yaml: '*' }, peerDependenciesMeta: { yaml: { optional: true } } },
            'node_modules/vitest': { version: '5.0.0', dependencies: { shared: '^1', '@scope/only': '^1', nested: '^2' } },
            'node_modules/shared': { version: '1.0.0' },
            'node_modules/@scope/only': { version: '1.0.0', optionalDependencies: { deep: '^1' } },
            'node_modules/deep': { version: '1.0.0' },
            // vitest's own copy of nested; vite's needs come from the root copy.
            'node_modules/vitest/node_modules/nested': { version: '2.0.0' },
            'node_modules/nested': { version: '1.0.0' },
        },
    };
    const pruned = JSON.parse(pruneLockfile(JSON.stringify(lock, null, 4), ['vitest']));
    assert.deepEqual(pruned.packages[''].devDependencies, { vite: '^8' });
    // The optional peer yaml is not installed, so it resolves to nothing; nested was only vitest's.
    assert.deepEqual(Object.keys(pruned.packages), ['', 'node_modules/vite', 'node_modules/shared']);
    assert.equal(pruneLockfile(JSON.stringify(lock, null, 4), []).split('\n')[1], '    "name": "app",');
});

test('ssr, the default, renders pages on the server', () => {
    for (const frontend of ['svelte', 'react']) {
        const app = make({ template: 'barebone', frontend, databases: ['sqlite'] });
        try {
            assert.match(app.read('.env.example'), /^INERTIA_SSR=true$/m);
            const vite = app.read('vite.config.ts');
            assert.match(vite, /^ {8}inertia\(\{ ssr: \{ host: '127\.0\.0\.1' \} \}\),$/m);
            assert.match(vite, /ssr: \{ noExternal: true \}/);
            const pkg = JSON.parse(app.read('package.json'));
            assert.equal(pkg.scripts['build:ssr'], 'vite build && vite build --ssr');
            assert.equal(pkg.scripts.ssr, 'node bootstrap/ssr/app.js');
            const docker = app.read('Dockerfile');
            assert.match(docker, /RUN rm -f public\/hot && npm run build:ssr/);
            assert.match(docker, /FROM node:24-alpine AS runtime/);
            assert.match(docker, /COPY --from=frontend-builder \/app\/bootstrap\/ssr \/app\/bootstrap\/ssr/);
            assert.match(docker, /^ENV INERTIA_SSR=true$/m);
            assert.match(docker, /^RUN apk add --no-cache tini$/m);
            assert.match(docker, /^ENTRYPOINT \["\/sbin\/tini", "-g", "--"\]$/m);
            assert.match(docker, /^CMD \["sh", "-c", "while :; do node bootstrap\/ssr\/app\.js; sleep 1; done & exec \.\/app"\]$/m);
            assert.match(app.read('.github/workflows/ci.yml'), /- run: npm run build:ssr/);
            const playwright = app.read('playwright.config.ts');
            assert.match(playwright, /command: 'npm run build:ssr && node bootstrap\/ssr\/app\.js'/);
            assert.match(playwright, /INERTIA_SSR: 'true',/);
            const spec = app.read('tests/e2e/rendering.spec.ts');
            assert.match(spec, /arrives rendered from the server/);
            assert.doesNotMatch(spec, /rendered in the browser'|test\.skip/);
            assert.match(app.read('README.md'), /\| Rendering \| Server-side rendering \|/);
        } finally {
            app.done();
        }
    }
});

test('csr keeps the app one Go binary', () => {
    for (const frontend of ['svelte', 'react']) {
        const app = make({ template: 'dashboard', frontend, rendering: 'csr', databases: ['sqlite'] });
        try {
            assert.match(app.read('.env.example'), /^INERTIA_SSR=false$/m);
            const vite = app.read('vite.config.ts');
            assert.match(vite, /^ {8}inertia\(\{ ssr: false \}\),$/m);
            assert.doesNotMatch(vite, /noExternal|build:ssr/);
            const pkg = JSON.parse(app.read('package.json'));
            assert.equal(pkg.scripts['build:ssr'], undefined);
            assert.equal(pkg.scripts.ssr, undefined);
            const docker = app.read('Dockerfile');
            assert.match(docker, /RUN rm -f public\/hot && npm run build$/m);
            assert.match(docker, /FROM alpine:3\.21 AS runtime/);
            assert.doesNotMatch(docker, /node:24-alpine AS runtime|bootstrap\/ssr|INERTIA_SSR|tini|ENTRYPOINT/);
            assert.match(docker, /^CMD \["\.\/app"\]$/m);
            const ci = app.read('.github/workflows/ci.yml');
            assert.match(ci, /- run: npm run build\n/);
            assert.doesNotMatch(ci, /build:ssr/);
            const playwright = app.read('playwright.config.ts');
            assert.match(playwright, /command: `npm run build && go run \. migrate:fresh/);
            assert.doesNotMatch(playwright, /13714|ssr/i);
            const spec = app.read('tests/e2e/rendering.spec.ts');
            assert.match(spec, /is rendered in the browser/);
            assert.doesNotMatch(spec, /from the server|test\.skip/);
            assert.match(app.read('README.md'), /\| Rendering \| Client-side rendering \|/);
            assert.match(app.read('README.md'), /INERTIA_SSR=false/);
        } finally {
            app.done();
        }
    }
});

test('the api template has no rendering choice', () => {
    const app = make({ template: 'api', rendering: 'csr', databases: ['sqlite'] });
    try {
        assert.doesNotMatch(app.read('.env.example'), /INERTIA_SSR|Server-side rendering/);
        const docker = app.read('Dockerfile');
        assert.match(docker, /FROM alpine:3\.21 AS runtime/);
        assert.match(docker, /^CMD \["\.\/app"\]$/m);
        assert.doesNotMatch(docker, /node|ssr/i);
    } finally {
        app.done();
    }
    assert.deepEqual(normalize({ template: 'api', rendering: 'csr' }).notes, ['Ignored --rendering csr: the api template has no frontend.']);
    assert.equal(normalize({ template: 'api' }).rendering, null);
    assert.throws(() => normalize({ rendering: 'isr' }), /Unknown rendering "isr"/);
});

test('the command and prompt carry the rendering', () => {
    assert.match(commandFor(normalize({ rendering: 'csr' }), 'acme'), / --rendering csr /);
    assert.doesNotMatch(commandFor(normalize({}), 'acme'), /--rendering/);
    assert.doesNotMatch(commandFor(normalize({ template: 'api', rendering: 'csr' }), 'acme'), /--rendering/);
    assert.match(agentPrompt(null), /3\. Rendering for dashboard and barebone: ssr \(/);
});

test('the views template renders Go templates with Tailwind and no JavaScript framework', () => {
    const app = make({ template: 'views', databases: ['sqlite'], theme: 'forest', frontend: 'react', features: ['verification'] });
    try {
        for (const view of ['layouts/base.html', 'layouts/auth.html', 'layouts/app.html', 'auth/login.html', 'auth/register.html', 'auth/forgot-password.html', 'auth/reset-password.html', 'dashboard.html', 'profile/show.html'])
            assert.ok(app.has(`resources/views/${view}`), view);
        assert.ok(!app.has('resources/views/app.html'));
        assert.ok(!app.has('resources/js'));
        for (const file of ['tsconfig.json', 'eslint.config.js', 'components.json', 'playwright.config.ts', 'vitest.config.ts', 'bootstrap/ssr']) assert.ok(!app.has(file), file);
        for (const dir of ['handlers/users', 'handlers/sidebarmenus', 'handlers/apitokens', 'handlers/twofactor']) assert.ok(!app.has(dir), dir);
        const pkg = JSON.parse(app.read('package.json'));
        assert.equal(pkg.name, 'acme');
        assert.deepEqual(Object.keys(pkg.scripts).sort(), ['build', 'dev', 'dev:queue', 'dev:server', 'dev:vite']);
        assert.doesNotMatch(JSON.stringify(pkg), /svelte|react|inertia|eslint|vitest|playwright/i);
        assert.match(app.read('resources/css/app.css'), /themes\/forest\.css/);
        assert.match(app.read('vite.config.ts'), /input: \['resources\/css\/app\.css'\]/);
        const boot = app.read('bootstrap/app.go');
        assert.doesNotMatch(boot, /inertia|@lgs/);
        assert.match(boot, /auth\.Session/);
        assert.match(app.read('handlers/sessions/sessions.go'), /web\.View\("auth\.login", nil\)/);
        assert.doesNotMatch(app.read('handlers/sessions/sessions.go'), /inertia/);
        assert.match(app.read('handlers/profile/show.go'), /web\.View\("profile\.show", ShowPage\{/);
        assert.match(app.read('tests/feature/dashboard_test.go'), /AssertViewIs\("dashboard"\)/);
        assert.doesNotMatch(app.read('.env.example'), /INERTIA_SSR/);
        assert.match(app.read('.env.example'), /^VITE_/m);
        const docker = app.read('Dockerfile');
        assert.match(docker, /RUN rm -f public\/hot && npm run build$/m);
        assert.match(docker, /FROM alpine:3\.21 AS runtime/);
        assert.match(docker, /^COPY vite\.config\.ts \.\/$/m);
        assert.doesNotMatch(docker, /bootstrap\/ssr|INERTIA_SSR|svelte/);
        const ci = app.read('.github/workflows/ci.yml');
        assert.doesNotMatch(ci, /npm run check|build:ssr|playwright|vitest/);
        assert.match(ci, /- run: npm run build\n/);
        assert.doesNotMatch(app.read('skills-lock.json'), /svelte|shadcn|inertia/i);
        for (const file of ['README.md', 'AGENTS.md', 'Dockerfile', '.env.example', 'vite.config.ts']) assert.doesNotMatch(app.read(file), /@lgs/, file);
    } finally {
        app.done();
    }
});

test('the command and prompt for the views template skip the frontend choices', () => {
    const opts = normalize({ template: 'views', theme: 'forest', packageManager: 'pnpm', testing: [] });
    const command = commandFor(opts, 'acme');
    assert.equal(command, 'pnpm dlx create-larago@latest acme --template views --db sqlite --theme forest --pm pnpm --yes');
    assert.match(agentPrompt(opts, 'acme'), /pnpm run build\./);
    assert.doesNotMatch(agentPrompt(opts, 'acme'), /run check/);
    assert.deepEqual(verifyCommands(opts), ['go vet ./...', 'go test ./...', 'pnpm run build']);
    assert.match(agentPrompt(null), /skip --frontend, --rendering, --features and --testing for the views template/);
});
