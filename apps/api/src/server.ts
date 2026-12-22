import { readFileSync } from 'node:fs';
import { createServer as createHttpsServer } from 'node:https';
import { createServer as createHttpServer } from 'node:http';
import { ensureLocalPostgres } from './database/local-postgres';
import { createApp } from './app';
import { createLogger } from './common/logger/logger';
import { loadEnv, parseCorsOrigins } from './config/env';
import { disconnectPrisma, getPrismaClient } from './database/prisma';
import { PrismaHealthRepository } from './modules/health/health.repository';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger({
    level: env.LOG_LEVEL,
    isProduction: env.NODE_ENV === 'production',
  });

  await ensureLocalPostgres(env);
  const prisma = getPrismaClient();
  const healthRepository = new PrismaHealthRepository(prisma);

  const app = createApp({
    logger,
    healthRepository,
    environment: env.NODE_ENV,
    corsOrigins: parseCorsOrigins(env.CORS_ORIGINS),
    rateLimitWindowMs: env.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  });

  const cert = process.env.DEV_TLS_CERT;
  const key = process.env.DEV_TLS_KEY;
  if ((cert || key) && (!cert || !key || env.NODE_ENV !== 'development'))
    throw Error('Development TLS requires both certificate and key in development mode.');
  const server =
    cert && key
      ? createHttpsServer(
          { cert: readFileSync(cert), key: readFileSync(key), minVersion: 'TLSv1.2' },
          app,
        )
      : createHttpServer(app);
  server.listen(env.API_PORT, env.API_HOST, () => {
    logger.info(
      {
        host: env.API_HOST,
        port: env.API_PORT,
        environment: env.NODE_ENV,
      },
      'Smart Note Assistant API listening',
    );
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutting down API server');
    server.close(async () => {
      await disconnectPrisma();
      logger.info('API server stopped cleanly');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();
