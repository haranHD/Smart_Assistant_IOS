import { z } from 'zod';
import type { ApiErrorDetail } from '@smart-note/shared-types';

/**
 * Validates supported application language codes.
 */
export const languageCodeSchema = z.enum(['en', 'ta']);

/**
 * Validates supported theme preference values.
 */
export const themeModeSchema = z.enum(['system', 'light', 'dark']);

/**
 * Validates UUID v4 / standard UUID strings.
 */
export const uuidSchema = z.string().uuid();

/**
 * Validates non-empty trimmed Unicode text (preserves Tamil and English characters).
 */
export const unicodeTitleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(255, 'Title must be at most 255 characters');

/**
 * Validates standard pagination query parameters.
 */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * Formats a ZodError into standardized API error details.
 */
export function formatZodErrors(error: z.ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : undefined,
    message: issue.message,
    code: issue.code,
  }));
}

export const profileFormSchema = z.strictObject({
  displayName: z.string().trim().min(1).max(100).regex(/\p{L}/u),
  email: z.email().max(254).nullable(),
  language: languageCodeSchema,
});
export const preferenceSchema = z.strictObject({
  language: languageCodeSchema,
  notificationsEnabled: z.boolean(),
  defaultPriority: z.enum(['low', 'normal', 'high']),
  defaultFilter: z.enum(['all', 'pending', 'completed']),
  taskSort: z.enum(['newest', 'priority', 'title']),
});
