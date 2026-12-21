import {
  API_ROUTES,
  type HealthCheckPayload,
  type ReadinessCheckPayload,
} from '@smart-note/contracts';
import type { ApiSuccessResponse } from '@smart-note/shared-types';
import { apiClient } from './client';

export async function fetchApiHealth(): Promise<HealthCheckPayload> {
  const response = await apiClient.get<ApiSuccessResponse<HealthCheckPayload>>(API_ROUTES.HEALTH);
  return response.data.data;
}

export async function fetchSpeechReadiness() {
  const response =
    await apiClient.get<ApiSuccessResponse<{ ready: boolean }>>('/api/v1/voice/health');
  return response.data.data?.ready === true;
}

export async function fetchApiReadiness(): Promise<ReadinessCheckPayload> {
  const response = await apiClient.get<ApiSuccessResponse<ReadinessCheckPayload>>(
    API_ROUTES.HEALTH_READY,
    {
      // Treat 503 readiness responses as valid structured payloads for diagnostics
      validateStatus: (status) => status === 200 || status === 503,
    },
  );
  return response.data.data;
}
