import { z } from 'zod';

export const updatePasswordSchema = z
    .object({
        current_password: z.string().min(1, 'Enter your current password.'),
        password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
        password_confirmation: z.string(),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match.',
        path: ['password_confirmation'],
    });
