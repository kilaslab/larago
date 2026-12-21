// Drives the forms of a running dashboard project in a real browser, so the
// zod checks, the Go errors and what each form sends are tested end to end on
// both frontends. Usage: node cli/test/forms.mjs <base-url>
// Needs playwright-core and a Chrome; CHROME_PATH points at it. RENDERING=ssr
// or csr also checks how the first page load arrives.
import assert from 'node:assert/strict';

import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8000';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });

// Hydration problems the browser reports: Svelte's warning, React's errors
// #418-#425 (minified in production builds).
const hydration = [];

// Every non-GET request the page sends, so a test can prove the browser held a bad form back.
async function open() {
    const context = await browser.newContext();
    const page = await context.newPage();
    const sent = [];
    page.on('request', (request) => {
        if (request.method() !== 'GET') sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
    });
    page.on('pageerror', (error) => {
        throw error;
    });
    page.on('console', (message) => {
        if (/hydrat|react\.dev\/errors\/4(18|19|21|23|25)|Minified React error #4(18|19|21|23|25)/i.test(message.text())) hydration.push(`${page.url()}: ${message.text()}`);
    });
    return { context, page, sent };
}

async function see(page, text) {
    await page.getByText(text, { exact: true }).first().waitFor({ timeout: 5000 });
}

async function gone(page, text) {
    await page.getByText(text, { exact: true }).first().waitFor({ state: 'detached', timeout: 5000 });
}

async function submit(page) {
    await page.click('button[type="submit"]');
}

async function signIn(page, password = 'password') {
    await page.goto(`${base}/login`);
    await page.fill('#email', 'test@example.com');
    await page.fill('#password', password);
    await Promise.all([page.waitForURL('**/dashboard'), submit(page)]);
}

const steps = [];
async function step(name, run) {
    await run();
    steps.push(name);
    console.log(`ok - ${name}`);
}

try {
    if (process.env.RENDERING) {
        await step(`rendering: the first page load is ${process.env.RENDERING === 'ssr' ? 'rendered on the server' : 'rendered in the browser'}`, async () => {
            const html = await (await fetch(`${base}/login`)).text();
            assert.equal(html.includes('Welcome back'), process.env.RENDERING === 'ssr');
        });
    }

    await step('login: empty fields are stopped in the browser', async () => {
        const { context, page, sent } = await open();
        await page.goto(`${base}/login`);
        await submit(page);
        await see(page, 'Enter your email address.');
        await see(page, 'Enter your password.');
        assert.deepEqual(sent, []);

        // After the first submit the schema runs on every change.
        await page.fill('#email', 'not-an-email');
        await see(page, 'Enter a valid email address.');
        await page.fill('#email', 'test@example.com');
        await gone(page, 'Enter a valid email address.');
        assert.deepEqual(sent, []);

        await page.fill('#password', 'wrong-password');
        await submit(page);
        await see(page, 'Invalid email or password.');
        assert.deepEqual(sent, ['POST /login']);

        await page.fill('#password', 'password');
        await Promise.all([page.waitForURL('**/dashboard'), submit(page)]);
        await context.close();
    });

    await step('register: a mismatched confirmation is stopped in the browser', async () => {
        const { context, page, sent } = await open();
        await page.goto(`${base}/register`);
        await page.fill('#name', 'Form Tester');
        await page.fill('#email', 'form-tester@example.com');
        await page.fill('#password', 'short');
        await page.fill('#password_confirmation', 'different');
        await submit(page);
        await see(page, 'Use at least 8 characters.');
        await page.fill('#password', 'long-enough-1');
        await see(page, 'Passwords do not match.');
        assert.deepEqual(sent, []);
        await context.close();
    });

    await step('users: create checks fields; edit keeps the password when it is blank', async () => {
        const { context, page, sent } = await open();
        await signIn(page);
        sent.length = 0;

        await page.goto(`${base}/users/create`);
        await submit(page);
        await see(page, 'Enter a name.');
        await see(page, 'Enter an email address.');
        await see(page, 'Enter a password.');
        assert.deepEqual(sent, []);

        await page.goto(`${base}/users/1/edit`);
        await page.fill('#name', 'Test User Renamed');
        await Promise.all([page.waitForURL('**/users'), submit(page)]);
        await see(page, 'Test User Renamed');
        assert.deepEqual(sent, ['PUT /users/1']);
        await context.close();

        // The blank password was left out, so the old one still works.
        const again = await open();
        await signIn(again.page);
        await again.context.close();
    });

    await step('access levels: slug follows the name, level must be a number', async () => {
        const { context, page, sent } = await open();
        await signIn(page);
        sent.length = 0;

        await page.goto(`${base}/user-access-levels/create`);
        await page.fill('#name', 'Support Team');
        assert.equal(await page.inputValue('#slug'), 'support_team');
        await page.fill('#level', '');
        await submit(page);
        await see(page, 'Enter a level as a number.');
        assert.deepEqual(sent, []);

        await page.fill('#level', '5');
        await gone(page, 'Enter a level as a number.');
        await Promise.all([page.waitForURL('**/user-access-levels'), submit(page)]);
        await see(page, 'Support Team');
        assert.deepEqual(sent, ['POST /user-access-levels']);

        // The Go rules still apply: the slug is taken now.
        await page.goto(`${base}/user-access-levels/create`);
        await page.fill('#name', 'Support Team');
        await submit(page);
        await page.locator('#slug[aria-invalid="true"]').waitFor({ timeout: 5000 });
        await context.close();
    });

    await step('sidebar menus: required fields are stopped in the browser', async () => {
        const { context, page, sent } = await open();
        await signIn(page);
        sent.length = 0;

        await page.goto(`${base}/sidebar-menus/create`);
        await submit(page);
        await see(page, 'Enter a label.');
        await see(page, 'Enter an href.');
        assert.deepEqual(sent, []);
        await context.close();
    });
    await step('hydration: no page reported a mismatch', async () => {
        assert.deepEqual(hydration, []);
    });
} finally {
    await browser.close();
}

console.log(`${steps.length} form checks passed`);
