import { expect, test } from '@playwright/test';

// @lgs-if ssr
test('the first page load arrives rendered from the server and hydrates in place', async ({ page, request }) => {
    const html = await (await request.get('/login')).text();

    expect(html).toContain('Welcome back');

    // A production build logs nothing on a hydration mismatch: it changes the
    // text, or throws the server's HTML away and renders the page again. So
    // keep what the HTML parser built, before the app's scripts run, and check
    // that the hydrated page kept the same elements and the same text.
    type Server = { server: { nodes: Set<Element>; text: string } };
    await page.addInitScript(() => {
        document.addEventListener('readystatechange', () => {
            if (document.readyState !== 'interactive') return;
            (window as unknown as Server).server = {
                nodes: new Set(document.querySelectorAll('#app *')),
                text: document.getElementById('app')?.textContent ?? '',
            };
        });
    });
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const heading = page.getByRole('heading', { name: 'Welcome back' });
    expect(await heading.evaluate((el) => (window as unknown as Server).server.nodes.has(el))).toBe(true);
    const text = await page.evaluate(() => [
        (window as unknown as Server).server.text,
        document.getElementById('app')?.textContent,
    ]);
    expect(text[1]).toBe(text[0]);
});
// @lgs-end
// @lgs-if !ssr
test('the first page load is rendered in the browser', async ({ request }) => {
    test.skip(true, 'The template source renders on the server.'); // @lgs ssr
    const html = await (await request.get('/login')).text();

    expect(html).not.toContain('Welcome back');
});
// @lgs-end

test('the page starts in the browser without errors and checks the form', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.waitForLoadState('networkidle');
    // The browser's own check answers, so the page is live, not only drawn.
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Enter your email address.')).toBeVisible();

    expect(errors).toEqual([]);
});
