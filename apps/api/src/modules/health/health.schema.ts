import { z } from 'zod';

/**
 * Phase 1 health endpoints take no query or body parameters.
 * Keeping an explicit schema module preserves uniform module boundaries.
 */
export const healthQuerySchema = z.object({}).strict();
