import { z } from 'zod';

// Mirrors StoreUserAccessLevel and UpdateUserAccessLevel in handlers/useraccesslevels/useraccesslevels.go.
export const accessLevelSchema = z.object({
    name: z.string().trim().min(1, 'Enter a name.').max(255, 'The name may not be greater than 255 characters.'),
    slug: z
        .string()
        .trim()
        .min(1, 'Enter a slug.')
        .max(100, 'The slug may not be greater than 100 characters.')
        .toLowerCase(),
    level: z
        .number({ error: 'Enter a level as a number.' })
        .int('Level must be a whole number.')
        .min(0, 'Level must be 0 or more.'),
    description: z.string().max(500, 'The description may not be greater than 500 characters.'),
});
