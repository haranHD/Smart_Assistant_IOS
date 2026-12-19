import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/common/validation/env.schema';

describe('parseEnv', () => {
  it('parses valid environment configuration with defaults', () => {
    const parsed = parseEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/smart_note_assistant',
    });

    expect(parsed.NODE_ENV).toBe('development');
    expect(parsed.API_PORT).toBe(4000);
    expect(parsed.API_HOST).toBe('0.0.0.0');
    expect(parsed.LOG_LEVEL).toBe('info');
    expect(parsed.RATE_LIMIT_MAX_REQUESTS).toBe(100);
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/i);
  });

  it('throws when DATABASE_URL is not a PostgreSQL URL', () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
      }),
    ).toThrow(/PostgreSQL/i);
  });
});
