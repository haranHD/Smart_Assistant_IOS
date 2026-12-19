export interface DatabasePingResult {
  connected: boolean;
  latencyMs?: number;
  message?: string;
}

export interface HealthRepository {
  pingDatabase(): Promise<DatabasePingResult>;
}
