import { z } from 'zod';
export const id = z.uuid();
export const base = { title: z.string().trim().min(1).max(255) };
export const fields = { ...base, description: z.string().max(10000).nullable().optional() };
export const task = z.strictObject({
  ...fields,
  priority: z.enum(['low', 'normal', 'high']).optional(),
});
export const status = z.strictObject({ status: z.enum(['pending', 'completed']) });
export const query = z.object({
  view: z.literal('page').optional(),
  filter: z
    .enum(['all', 'active', 'paused', 'enabled', 'disabled', 'pinned', 'unpinned'])
    .optional(),
  sort: z.enum(['newest', 'priority', 'title']).optional(),
  search: z.string().max(255).optional(),
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.enum(['pending', 'completed']).optional(),
});
export type Query = z.infer<typeof query>;
