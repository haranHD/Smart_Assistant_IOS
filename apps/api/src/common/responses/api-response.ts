import type { Request, Response } from 'express';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiSuccessResponse,
} from '@smart-note/shared-types';
import { getRequestId } from '../middleware/request-id';

export function sendSuccess<T>(
  _req: Request,
  res: Response,
  data: T,
  statusCode = 200,
): Response<ApiSuccessResponse<T>> {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: {
      requestId: getRequestId(res),
      timestamp: new Date().toISOString(),
    },
  };

  return res.status(statusCode).json(payload);
}

export function sendError(
  _req: Request,
  res: Response,
  options: {
    statusCode: number;
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  },
): Response<ApiErrorResponse> {
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: options.code,
      message: options.message,
      details: options.details,
      requestId: getRequestId(res),
      timestamp: new Date().toISOString(),
    },
  };

  return res.status(options.statusCode).json(payload);
}
