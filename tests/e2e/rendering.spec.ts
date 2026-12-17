import { expect, test } from '@playwright/test';

// @lgs-if ssr
test('the first page load arrives rendered from the server', async ({ request }) => {
    const html = await (await request.get('/login')).text();

    expect(html).toContain('Welcome back');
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
