import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';

import { LoginForm } from '@/modules/auth/login-form';

afterEach(cleanup);

test('the login form asks for the email address when it is sent empty', async () => {
    render(<LoginForm />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeTruthy();
});
