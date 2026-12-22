export interface MobileAppConfig {
  apiBaseUrl: string;
  appEnv: string;
  isLocalhostApiUrl: boolean;
}

const DEFAULT_API_BASE_URL = 'http://localhost:4000';

export function normalizeApiBaseUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim();
  const base = trimmed && trimmed.length > 0 ? trimmed : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, '');
}

export function getMobileConfig(): MobileAppConfig {
  const localPort = process.env.EXPO_PUBLIC_LOCAL_API_PORT;
  const apiBaseUrl = normalizeApiBaseUrl(
    typeof window !== 'undefined' && window.location?.hostname === 'localhost'
      ? localPort && /^\d{1,5}$/.test(localPort)
        ? 'http://localhost:' + localPort
        : DEFAULT_API_BASE_URL
      : process.env.EXPO_PUBLIC_API_BASE_URL,
  );
  const appEnv = process.env.EXPO_PUBLIC_APP_ENV?.trim() || 'development';
  const isLocalhostApiUrl = apiBaseUrl.includes('localhost') || apiBaseUrl.includes('127.0.0.1');

  return {
    apiBaseUrl,
    appEnv,
    isLocalhostApiUrl,
  };
}
