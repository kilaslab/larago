import { defineConfig, devices } from '@playwright/test';

// The end-to-end tests run against the real Go app: Playwright builds the
// frontend, migrates a fresh SQLite database apart from the development one
// and serves the app on its own port.
// @lgs-if ssr
// The SSR build's Node server renders each first page load, as in production.
// @lgs-end
const port = 8123;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
    testDir: './tests/e2e',
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    use: { baseURL, trace: 'retain-on-failure' },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: [
        // @lgs-if ssr
        {
            command: 'npm run build:ssr && node bootstrap/ssr/app.js',
            url: 'http://127.0.0.1:13714/health',
            timeout: 180_000,
        },
        // @lgs-end
        {
            command: `go run . migrate:fresh --force && go run . serve --host 127.0.0.1 --port ${port}`,
            url: `${baseURL}/up`,
            timeout: 180_000,
            env: {
                APP_URL: baseURL,
                DATABASE_URL: 'sqlite:storage/e2e.sqlite',
                SESSION_DRIVER: 'database',
                CACHE_STORE: 'database',
                QUEUE_CONNECTION: 'database',
                MAIL_MAILER: 'log',
                INERTIA_SSR: 'true', // @lgs ssr
            },
        },
    ],
});
