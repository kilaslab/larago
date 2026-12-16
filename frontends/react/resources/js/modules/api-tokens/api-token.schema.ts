import { z } from 'zod';

export const apiTokenSchema = z.object({
    name: z.string().trim().min(1, 'Enter a name.').max(255),
    abilities: z.array(z.string()).min(1, 'Pick at least one permission.'),
});
