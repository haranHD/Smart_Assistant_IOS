import type { DatabaseConnectivity, HealthStatus } from '@smart-note/shared-types';

/**
 * Base versioned API prefix.
 */
export const API_V1_PREFIX = '/api/v1' as const;

/**
 * Versioned API route constants.
 * Phase 1 exposes health and readiness routes; domain namespaces are reserved for later phases.
 */
export const API_ROUTES = {
  HEALTH: `${API_V1_PREFIX}/health`,
  HEALTH_READY: `${API_V1_PREFIX}/health/ready`,
  DOCS: `${API_V1_PREFIX}/docs`,
  PROFILE: '/api/v1/profile',
  PREFERENCES: '/api/v1/preferences',
  TODO: '/api/v1/todo',
  TASKS: `${API_V1_PREFIX}/tasks`,
  REPETITIVE_TASKS: `${API_V1_PREFIX}/repetitive-tasks`,
  NOTES: `${API_V1_PREFIX}/notes`,
  REMINDERS: `${API_V1_PREFIX}/reminders`,
  VOICE: `${API_V1_PREFIX}/voice`,
  AUTH: `${API_V1_PREFIX}/auth`,
} as const;

/**
 * Canonical API error codes.
 */
export const ERROR_CODES = {
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  DATABASE_UNAVAILABLE: 'DATABASE_UNAVAILABLE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/**
 * Liveness payload returned by GET /api/v1/health.
 */
export interface HealthCheckPayload {
  status: HealthStatus;
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

/**
 * Readiness payload returned by GET /api/v1/health/ready.
 */
export interface ReadinessCheckPayload {
  status: HealthStatus;
  service: string;
  timestamp: string;
  checks: {
    database: {
      status: DatabaseConnectivity;
      latencyMs?: number;
      message?: string;
    };
  };
}

export interface PersonalProfile {
  displayName: string | null;
  email: string | null;
  language: 'en' | 'ta';
}
export interface PlannerPreferences {
  language: PersonalProfile['language'];
  notificationsEnabled: boolean;
  defaultPriority: 'low' | 'normal' | 'high';
  defaultFilter: 'all' | 'pending' | 'completed';
  taskSort: 'newest' | 'priority' | 'title';
}

export type TodoIdentity =
  | { source: 'task'; sourceId: string; id: string }
  | { source: 'occurrence'; sourceId: string; id: string; recurringTaskId: string };

export type SpeechLanguage = 'en' | 'ta' | 'auto';
export interface SpeechTranscript {
  text: string;
  detectedLanguage: string;
  languageProbability: number | null;
  audioDurationSeconds: number;
  processingTimeMs: number;
}
