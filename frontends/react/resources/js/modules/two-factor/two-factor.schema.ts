import { z } from 'zod';

export const twoFactorChallengeSchema = z.object({ code: z.string().trim(), recovery_code: z.string().trim() });

export const twoFactorConfirmSchema = z.object({ code: z.string().trim().min(1, 'Enter the code.') });
