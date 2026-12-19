import type { Request, Response } from 'express';
import { sendSuccess } from '../../common/responses/api-response';
import type { HealthService } from './health.service';

export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  getHealth = (req: Request, res: Response): void => {
    const payload = this.healthService.getLiveness();
    sendSuccess(req, res, payload, 200);
  };

  getReadiness = async (req: Request, res: Response): Promise<void> => {
    const { ready, payload } = await this.healthService.getReadiness();
    sendSuccess(req, res, payload, ready ? 200 : 503);
  };
}
