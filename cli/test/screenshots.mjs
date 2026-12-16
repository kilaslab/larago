// Takes the README and landing page screenshots from a running dashboard
// project. Usage: node cli/test/screenshots.mjs <base-url> <out-dir> <frontend> <themes-dir>
// Needs playwright-core and a Chrome; CHROME_PATH points at it.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [base, out, frontend, themesDir] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
const page = await context.newPage();

async function settle() {
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
}

async function shot(name) {
    await settle();
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log(`saved ${name}.png`);
}

// Both frontends follow the system colour scheme until someone picks one.
async function appearance(mode) {
    await page.emulateMedia({ colorScheme: mode });
    await page.reload();
}

await page.goto(`${base}/login`);
await shot(`${frontend}-login`);

await page.fill('#email', 'test@example.com');
await page.fill('#password', 'password');
await Promise.all([page.waitForURL('**/dashboard'), page.click('button[type="submit"]')]);
await shot(`${frontend}-dashboard`);

await appearance('dark');
await shot(`${frontend}-dashboard-dark`);
await appearance('light');

await page.goto(`${base}/users`);
await shot(`${frontend}-users`);

await page.goto(`${base}/sidebar-menus`);
await shot(`${frontend}-sidebar-menus`);

// The colour presets are CSS variables, so each one is laid over the running
// app instead of building a project per preset.
if (themesDir) {
    await page.goto(`${base}/dashboard`);
    for (const file of readdirSync(themesDir).filter((name) => name.endsWith('.css')).sort()) {
        await page.reload();
        await settle();
        await page.addStyleTag({ content: readFileSync(join(themesDir, file), 'utf8') });
        await shot(`theme-${file.replace(/\.css$/, '')}`);
    }
}

await browser.close();
