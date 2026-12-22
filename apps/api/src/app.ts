import cors from 'cors';
import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Logger } from 'pino';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { API_ROUTES, API_V1_PREFIX, ERROR_CODES } from '@smart-note/contracts';
import { AppError } from './common/errors/app-error';
import { createErrorHandler } from './common/middleware/error-handler';
import { notFoundMiddleware } from './common/middleware/not-found';
import { requestIdMiddleware } from './common/middleware/request-id';
import { sendError } from './common/responses/api-response';
import { createOpenApiSpec } from './config/openapi';
import type { HealthRepository } from './modules/health/health.types';
import { createApiV1Router } from './routes';

export interface CreateAppOptions {
  logger: Logger;
  healthRepository: HealthRepository;
  environment: string;
  corsOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
}

export function createApp(options: CreateAppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestIdMiddleware);

  app.use(
    pinoHttp({
      logger: options.logger,
      serializers: {
        res: (r) => ({ statusCode: r.statusCode }),
        req: (r) => ({ method: r.method, url: r.url?.split('?')[0] }),
      },
      customProps: (_req, res) => ({
        requestId: (res as express.Response).locals?.requestId,
      }),
    }),
  );

  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || options.corsOrigins.includes('*') || options.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(
          new AppError({
            message: 'Origin not allowed by CORS',
            statusCode: 403,
            code: ERROR_CODES.VALIDATION_ERROR,
          }),
        );
      },
      credentials: true,
    }),
  );

  const budget = (limit: number) =>
    rateLimit({
      windowMs: options.rateLimitWindowMs,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (req, res) => {
        sendError(req, res, {
          statusCode: 429,
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message: 'Too many requests, please try again later.',
        });
      },
    });
  const interactive = budget(options.rateLimitMaxRequests);
  const probes = budget(
    Math.min(
      options.rateLimitMaxRequests,
      Math.max(1, Math.ceil(options.rateLimitWindowMs / 1000)),
    ),
  );
  app.use((req, res, next) => {
    const health =
      (req.method === 'GET' || req.method === 'HEAD') &&
      (req.path === API_ROUTES.HEALTH || req.path === API_ROUTES.HEALTH_READY);
    return (health ? probes : interactive)(req, res, next);
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  const openApiSpec = createOpenApiSpec(options.environment);
  app.use(API_ROUTES.DOCS, swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.get(`${API_ROUTES.DOCS}.json`, (_req, res) => {
    res.json(openApiSpec);
  });

  app.use(
    API_V1_PREFIX,
    createApiV1Router({
      healthRepository: options.healthRepository,
      environment: options.environment,
    }),
  );

  app.use(notFoundMiddleware);
  app.use(createErrorHandler(options.logger));

  return app;
}
