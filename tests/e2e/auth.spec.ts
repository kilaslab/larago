import { expect, type Page, test } from '@playwright/test';

async function register(page: Page) {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Jane Doe');
    await page.getByLabel('Email address').fill(`jane-${Date.now()}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('correct-horse-battery');
    await page.getByLabel('Confirm password').fill('correct-horse-battery');
    await page.getByRole('checkbox', { name: /I agree to the Terms of Service/ }).check(); // @lgs terms
    await page.getByRole('button', { name: 'Create account' }).click();
}

// @lgs-if !verification
test('a new user registers, reaches the dashboard and signs out', async ({ page }) => {
    test.skip(true, 'The template source has email verification on, so sign-up stops at the notice.'); // @lgs verification
    await register(page);

    await expect(page).toHaveURL(/\/dashboard$/);
    await page.getByRole('button', { name: 'User menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});
// @lgs-end
// @lgs-if verification
test('a new user registers, gets the verify-email notice and signs out', async ({ page }) => {
    await register(page);

    await expect(page).toHaveURL(/\/email\/verify$/);
    await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
    await page.getByRole('button', { name: 'sign out' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});
// @lgs-end
