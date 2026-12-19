import dotenv from 'dotenv';
import path from 'node:path';
import { parseEnv, type AppEnv } from '../common/validation/env.schema';

let cachedEnv: AppEnv | null = null;

/**
 * Loads .env files (app-local first, then monorepo root) and validates required variables.
 */
export function loadEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

  cachedEnv = parseEnv(process.env);
  return cachedEnv;
}

/**
 * Parses a comma-separated CORS_ORIGINS configuration string into a trimmed origin list.
 */
export function parseCorsOrigins(originsRaw: string): string[] {
  return originsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
