import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';

import LoginForm from '@/modules/auth/login-form.svelte';

test('the login form asks for the email address when it is sent empty', async () => {
    render(LoginForm);

    await fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeTruthy();
});
