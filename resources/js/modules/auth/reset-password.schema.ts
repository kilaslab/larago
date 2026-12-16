import { z } from 'zod';

export const resetPasswordSchema = z
    .object({
        token: z.string().min(1, 'This reset link is not valid.'),
        email: z.string().min(1, 'Enter your email address.').pipe(z.email('Enter a valid email address.')),
        password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
        password_confirmation: z.string(),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match.',
        path: ['password_confirmation'],
    });
