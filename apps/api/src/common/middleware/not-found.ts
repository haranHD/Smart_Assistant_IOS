import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '@smart-note/contracts';
import { AppError } from '../errors/app-error';

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError({
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      statusCode: 404,
      code: ERROR_CODES.NOT_FOUND,
    }),
  );
}
