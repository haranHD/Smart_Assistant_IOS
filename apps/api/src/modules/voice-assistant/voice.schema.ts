import { z } from 'zod';
export const audioByteLimit = 10 * 1024 * 1024;
export const readiness = z.object({ ready: z.literal(true), loadMs: z.number().nullable() });
export const language = z.enum(['en', 'ta', 'auto']);
export const result = z.object({
  text: z.string().trim().min(1).max(12000),
  detectedLanguage: z.string().min(2).max(10),
  languageProbability: z.number().min(0).max(1).nullable(),
  audioDurationSeconds: z.number().positive(),
  processingTimeMs: z.number().nonnegative(),
});
export const types = new Set([
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/wave',
  'audio/vnd.wave',
  'audio/x-wav',
  'audio/mpeg',
  'audio/aac',
]);
