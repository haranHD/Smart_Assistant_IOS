import type { PrismaClient } from '@prisma/client';
import type { DatabasePingResult, HealthRepository } from './health.types';

export class PrismaHealthRepository implements HealthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async pingDatabase(): Promise<DatabasePingResult> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        connected: true,
        latencyMs: Date.now() - start,
      };
    } catch {
      return {
        connected: false,
        latencyMs: Date.now() - start,
        message: 'PostgreSQL database is unreachable',
      };
    }
  }
}
