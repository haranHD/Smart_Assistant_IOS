import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@smart-note/shared-types';
import { getMobileConfig } from '@/config/env';

export class ApiClientError extends Error {
  public readonly statusCode?: number;
  public readonly code: string;

  constructor(options: { message: string; statusCode?: number; code?: string }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.statusCode = options.statusCode;
    this.code = options.code ?? 'API_REQUEST_FAILED';
  }
}

const config = getMobileConfig();

export const apiClient = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError) {
      const apiError = error.response?.data as ApiErrorResponse | undefined;
      return Promise.reject(
        new ApiClientError({
          message: apiError?.error?.message ?? error.message ?? 'Network request failed',
          statusCode: error.response?.status,
          code: apiError?.error?.code ?? error.code,
        }),
      );
    }

    return Promise.reject(
      new ApiClientError({
        message: error instanceof Error ? error.message : 'Unknown API error',
      }),
    );
  },
);
