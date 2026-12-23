import { onlineManager } from '@tanstack/react-query';
import { reminderStore } from './reminderStore';
import { preview } from '@/config/preview';
import { createPreview } from './preview';
import { current, renew, browserOptions, forget } from './session';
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
  ...(preview ? { adapter: createPreview(reminderStore) } : {}),
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((request) => {
  if (preview) return request;
  if (!onlineManager.isOnline()) throw new ApiClientError({ message: 'Offline', code: 'OFFLINE' });
  const session = current();
  if (session && (request.baseURL !== config.apiBaseUrl || !request.url?.startsWith('/api/v1/')))
    throw Error('Unexpected API destination');
  if (session) request.headers.set('X-SNA-Session', session.sessionId);
  if (session) request.headers.Authorization = 'Bearer ' + session.accessToken;
  return request;
});
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config) {
    const request = error.config as typeof error.config & { retried?: boolean };
    const s = current();
    if (s && request.headers.get('X-SNA-Session') === s.sessionId && !request.retried) {
      request.retried = true;
      if (request.headers.Authorization === 'Bearer ' + s.accessToken) await renew(s);
      if (current()?.sessionId === s.sessionId) return apiClient.request(request);
    }
  }
  throw error;
});
export async function logout(all = false) {
  const session = current();
  if (!session) return;
  await apiClient.post(
    '/api/v1/auth/' + (all ? 'logout-all' : 'logout'),
    {},
    session.refreshToken ? {} : browserOptions,
  );
  if (current()?.sessionId === session.sessionId) await forget();
}
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof ApiClientError) throw error;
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
