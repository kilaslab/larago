import { z } from 'zod';

export const createUserSchema = z.object({
    name: z.string().min(1, 'Enter a name.').max(255, 'Use 255 characters or fewer.'),
    email: z
        .string()
        .min(1, 'Enter an email address.')
        .max(255, 'Use 255 characters or fewer.')
        .pipe(z.email('Enter a valid email address.')),
    password: z.string().min(1, 'Enter a password.').min(8, 'Use at least 8 characters.'),
});

export const updateUserSchema = z.object({
    name: z.string().min(1, 'Enter a name.').max(255, 'Use 255 characters or fewer.'),
    email: z
        .string()
        .min(1, 'Enter an email address.')
        .max(255, 'Use 255 characters or fewer.')
        .pipe(z.email('Enter a valid email address.')),
    password: z.string().refine((value) => value === '' || value.length >= 8, 'Use at least 8 characters.'),
});

export type UpdateUserInput = z.output<typeof updateUserSchema>;
