import pino, { type Logger } from 'pino';

export function createLogger(options?: { level?: string; isProduction?: boolean }): Logger {
  const level = options?.level ?? process.env.LOG_LEVEL ?? 'info';
  const isProduction = options?.isProduction ?? process.env.NODE_ENV === 'production';

  return pino({
    level,
    base: {
      service: 'smart-note-assistant-api',
    },
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie'],
      censor: '[REDACTED]',
    },
    formatters: {
      level: (label) => ({ level: label }),
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    ...(isProduction ? {} : {}),
  });
}
