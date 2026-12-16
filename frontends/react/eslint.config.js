// ESLint for the React frontend. Prettier formats; eslint-config-prettier
// turns off the rules that would fight it. `npm run lint` runs this file.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
    { ignores: ['public/', 'bootstrap/ssr/', 'storage/', 'node_modules/', 'cli/', 'site/', '.agents/'] },
    js.configs.recommended,
    ...ts.configs.recommended,
    reactHooks.configs.flat.recommended,
    prettier,
    {
        languageOptions: { globals: { ...globals.browser, ...globals.node } },
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
        },
    },
);
