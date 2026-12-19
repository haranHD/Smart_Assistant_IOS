/**
 * Supported application interface languages.
 * English ('en') and Tamil ('ta') are mandatory for Phase 1+.
 */
export type LanguageCode = 'en' | 'ta';

/**
 * Supported UI appearance modes.
 */
export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * Standard service health status values.
 */
export type HealthStatus = 'ok' | 'degraded' | 'error';

/**
 * Database connectivity state reported by readiness probes.
 */
export type DatabaseConnectivity = 'connected' | 'disconnected';

/**
 * Task completion states used across To-Do and occurrence models.
 */
export type TaskStatus = 'pending' | 'completed';

/**
 * Supported recurrence frequencies for repetitive tasks (used in future phases).
 */
export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';

/**
 * Proposed NLP intent identifiers for the future voice assistant pipeline.
 */
export type VoiceIntentType =
  | 'CREATE_TASK'
  | 'UPDATE_TASK'
  | 'COMPLETE_TASK'
  | 'CREATE_RECURRING_TASK'
  | 'CREATE_NOTE'
  | 'CREATE_REMINDER'
  | 'UNKNOWN';

/**
 * Standard API success envelope.
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    requestId?: string;
    timestamp: string;
  };
}

/**
 * Standard API error detail item.
 */
export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

/**
 * Standard API error envelope.
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
    timestamp: string;
  };
}
