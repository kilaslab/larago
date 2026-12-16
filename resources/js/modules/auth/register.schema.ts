import { z } from 'zod';

export const registerSchema = z
    .object({
        name: z.string().min(1, 'Enter your name.').max(255, 'Use 255 characters or fewer.'),
        email: z
            .string()
            .min(1, 'Enter your email address.')
            .max(255, 'Use 255 characters or fewer.')
            .pipe(z.email('Enter a valid email address.')),
        password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
        password_confirmation: z.string(),
        terms: z.boolean().refine((accepted) => accepted, 'Accept the Terms of Service and Privacy Policy.'), // @lgs terms
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match.',
        path: ['password_confirmation'],
    });
