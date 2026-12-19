import type { NextFunction, Request, Response } from 'express';
import type { Logger } from 'pino';
import { ZodError } from 'zod';
import { ERROR_CODES } from '@smart-note/contracts';
import { formatZodErrors } from '@smart-note/validation';
import { AppError } from '../errors/app-error';
import { sendError } from '../responses/api-response';
import { getRequestId } from './request-id';

export function createErrorHandler(logger: Logger) {
  return function errorHandlerMiddleware(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction,
  ): void {
    const requestId = getRequestId(res);

    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        logger.error({ requestId }, err.message);
      } else {
        logger.warn({ code: err.code, requestId }, err.message);
      }

      sendError(req, res, {
        statusCode: err.statusCode,
        code: err.code,
        message: err.message,
        details: err.details,
      });
      return;
    }

    if (err instanceof ZodError) {
      logger.warn({ requestId, count: err.issues.length }, 'Request validation failed');
      sendError(req, res, {
        statusCode: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed',
        details: formatZodErrors(err),
      });
      return;
    }

    if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
      sendError(req, res, {
        statusCode: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid JSON',
      });
      return;
    }
    if (err instanceof Error && err.name.startsWith('Prisma')) {
      const code =
        'code' in err ? String(err.code) : 'errorCode' in err ? String(err.errorCode) : '';
      const [statusCode, message] = databaseFailure(code);
      logger.warn({ requestId, code }, 'Database request failed');
      sendError(req, res, {
        statusCode,
        code: statusCode === 400 ? ERROR_CODES.VALIDATION_ERROR : 'DATABASE_ERROR',
        message,
      });
      return;
    }
    logger.error({ requestId }, 'Unhandled error');
    sendError(req, res, {
      statusCode: 500,
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred',
    });
  };
}

function databaseFailure(code: string): [number, string] {
  switch (code) {
    case 'P2000':
    case 'P2006':
    case 'P2007':
    case 'P2011':
    case 'P2012':
    case 'P2013':
    case 'P2019':
    case 'P2020':
      return [400, 'Invalid data'];
    case 'P2001':
    case 'P2025':
      return [404, 'Record not found'];
    case 'P2002':
    case 'P2003':
    case 'P2014':
    case 'P2034':
      return [409, 'Conflict'];
    case 'P1001':
    case 'P1002':
    case 'P1008':
    case 'P1017':
    case 'P2024':
    case 'P2037':
      return [503, 'Database unavailable'];
    default:
      return [500, 'Database request failed'];
  }
}
