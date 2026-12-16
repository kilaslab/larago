import { z } from 'zod';

export const profileInformationSchema = z.object({
    name: z.string().trim().min(1, 'Enter your name.').max(255),
    email: z.string().min(1, 'Enter your email address.').pipe(z.email('Enter a valid email address.')),
});
