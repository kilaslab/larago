import { z } from 'zod';

export const confirmPasswordSchema = z.object({ password: z.string().min(1, 'Enter your password.') });
