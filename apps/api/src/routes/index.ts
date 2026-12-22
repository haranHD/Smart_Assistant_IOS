import { authRouter } from '../modules/auth/routes';
import { authorize } from '../modules/auth/session';
import { voiceRouter } from '../modules/voice-assistant/voice.routes';
import { router as planner } from '../modules/planner/routes';
import { Router } from 'express';
import { HealthController } from '../modules/health/health.controller';
import { createHealthRouter } from '../modules/health/health.routes';
import { HealthService } from '../modules/health/health.service';
import type { HealthRepository } from '../modules/health/health.types';

export function createApiV1Router(deps: {
  healthRepository: HealthRepository;
  environment: string;
}): Router {
  const router = Router();

  const healthService = new HealthService(deps.healthRepository, deps.environment);
  const healthController = new HealthController(healthService);

  router.use('/health', createHealthRouter(healthController));

  if (deps.environment !== 'production')
    router.use(
      (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        const address = req.socket.remoteAddress?.replace(/^::ffff:/, '');
        if (
          address === '127.0.0.1' ||
          address === '::1' ||
          address === req.socket.localAddress?.replace(/^::ffff:/, '') ||
          (address && address === process.env.DEV_PHONE_IP)
        )
          return next();
        res.sendStatus(403);
      },
      Router().use('/auth', authRouter(deps.environment)),
      authorize,
      planner,
      Router().use('/voice', voiceRouter()),
    );
  return router;
}
