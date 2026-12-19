import type { ApiErrorDetail } from '@smart-note/shared-types';
import { ERROR_CODES, type ErrorCode } from '@smart-note/contracts';

/**
 * Base operational application error handled centrally by the API error middleware.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ApiErrorDetail[];
  public readonly isOperational: boolean;

  constructor(options: {
    message: string;
    statusCode?: number;
    code?: ErrorCode;
    details?: ApiErrorDetail[];
    isOperational?: boolean;
  }) {
    super(options.message);
    this.name = 'AppError';
    this.statusCode = options.statusCode ?? 500;
    this.code = options.code ?? ERROR_CODES.INTERNAL_SERVER_ERROR;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
