import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ERROR_CODES } from '@smart-note/contracts';
import { formatZodErrors } from '@smart-note/validation';
import { AppError } from '../errors/app-error';

export function validateRequest(schemas: {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}) {
  return function validationMiddleware(req: Request, _res: Response, next: NextFunction): void {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        next(
          new AppError({
            message: 'Invalid route parameters',
            statusCode: 400,
            code: ERROR_CODES.VALIDATION_ERROR,
            details: formatZodErrors(parsed.error),
          }),
        );
        return;
      }
      req.params = parsed.data as Record<string, string>;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        next(
          new AppError({
            message: 'Invalid query parameters',
            statusCode: 400,
            code: ERROR_CODES.VALIDATION_ERROR,
            details: formatZodErrors(parsed.error),
          }),
        );
        return;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        next(
          new AppError({
            message: 'Invalid request body',
            statusCode: 400,
            code: ERROR_CODES.VALIDATION_ERROR,
            details: formatZodErrors(parsed.error),
          }),
        );
        return;
      }
      req.body = parsed.data;
    }

    next();
  };
}
