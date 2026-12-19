import type { HealthCheckPayload, ReadinessCheckPayload } from '@smart-note/contracts';
import { mapLivenessPayload, mapReadinessPayload } from './health.mapper';
import type { HealthRepository } from './health.types';

export class HealthService {
  private readonly serviceName = 'smart-note-assistant-api';
  private readonly serviceVersion = '0.1.0';

  constructor(
    private readonly healthRepository: HealthRepository,
    private readonly environment: string,
  ) {}

  getLiveness(): HealthCheckPayload {
    return mapLivenessPayload({
      service: this.serviceName,
      version: this.serviceVersion,
      environment: this.environment,
      uptimeSeconds: process.uptime(),
    });
  }

  async getReadiness(): Promise<{ ready: boolean; payload: ReadinessCheckPayload }> {
    const dbResult = await this.healthRepository.pingDatabase();
    const payload = mapReadinessPayload({
      service: this.serviceName,
      database: dbResult,
    });

    return {
      ready: dbResult.connected,
      payload,
    };
  }
}
