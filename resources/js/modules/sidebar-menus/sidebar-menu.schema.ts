import { z } from 'zod';

// Mirrors StoreSidebarMenu and UpdateSidebarMenu in handlers/sidebarmenus/sidebarmenus.go.
export const sidebarMenuSchema = z.object({
    parent_id: z.number().int().nullable(),
    label: z.string().trim().min(1, 'Enter a label.').max(255, 'The label may not be greater than 255 characters.'),
    href: z.string().trim().min(1, 'Enter an href.').max(255, 'The href may not be greater than 255 characters.'),
    icon: z.string().trim().min(1, 'Choose an icon.').max(100, 'The icon may not be greater than 100 characters.'),
    active_prefix: z.string().max(255, 'The active prefix may not be greater than 255 characters.'),
    sort_order: z.number({ error: 'Enter a sort order.' }).int().min(0, 'Sort order must be 0 or more.'),
    is_active: z.boolean(),
    access_level_ids: z.array(z.number().int()),
});
