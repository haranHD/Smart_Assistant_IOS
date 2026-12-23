import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { sendError, sendSuccess } from '../../common/responses/api-response';
import { audioByteLimit, language, types } from './voice.schema';
import {
  recognize,
  localProvider,
  SpeechFailure,
  synthesize,
  type Provider,
} from './voice.service';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fields: 1, fieldSize: 16, fileSize: audioByteLimit, parts: 3 },
}).single('audio');
const speech = z
  .object({
    text: z.string().trim().min(1).max(300),
    language: z.enum(['en', 'ta']),
    voice: z.enum(['simran', 'narrator']),
    pace: z.union([z.literal(0.75), z.literal(0.9), z.literal(1), z.literal(1.25)]),
  })
  .strict();
export function voiceRouter(provider: Provider = localProvider, speak = synthesize): Router {
  const router = Router();
  let active = 0;
  const handler: RequestHandler = async (req, res) => {
    const controller = new AbortController();
    res.once('close', () => controller.abort());
    const post = req.method === 'POST';
    const fail = (statusCode: number, code: string) =>
      sendError(req, res, { statusCode, code, message: 'Voice request failed' });
    if (post && active >= 2) {
      fail(429, 'BUSY');
      return;
    }
    if (post) active++;
    try {
      let body: FormData | undefined;
      if (post) {
        req.setTimeout(30000, () => req.destroy());
        await new Promise<void>((resolve, reject) =>
          upload(req, res, (error) =>
            error
              ? reject(
                  new SpeechFailure(
                    error.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
                    error.code === 'LIMIT_FILE_SIZE' ? 'TOO_LARGE' : 'INVALID_AUDIO',
                  ),
                )
              : resolve(),
          ),
        );
        req.setTimeout(0);
        const lang = language.safeParse(req.body?.language);
        if (!lang.success) throw new SpeechFailure(400, 'INVALID_LANGUAGE');
        if (!req.file?.size) throw new SpeechFailure(400, 'EMPTY_AUDIO');
        if (!types.has(req.file.mimetype)) throw new SpeechFailure(415, 'INVALID_AUDIO');
        body = new FormData();
        body.append('language', lang.data);
        body.append(
          'audio',
          new Blob([Uint8Array.from(req.file.buffer)], { type: req.file.mimetype }),
          'clip',
        );
      }
      const data = await recognize(provider, controller.signal, body);
      if (!res.destroyed) sendSuccess(req, res, data);
    } catch (e) {
      if (!res.destroyed) {
        if (e instanceof SpeechFailure) fail(e.status, e.message);
        else fail(503, 'SERVICE_UNAVAILABLE');
      }
    } finally {
      if (post) active--;
    }
  };
  router.get('/health', handler);
  router.post('/synthesize', rateLimit({ windowMs: 60000, limit: 10 }), async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const parsed = speech.safeParse(req.body);
    if (!parsed.success) {
      sendError(req, res, {
        statusCode: 400,
        code: 'INVALID_SPEECH',
        message: 'Invalid speech request',
      });
      return;
    }
    const controller = new AbortController();
    res.once('close', () => controller.abort());
    try {
      const data = await speak(parsed.data, controller.signal);
      if (!res.destroyed) sendSuccess(req, res, data);
    } catch {
      if (!res.destroyed)
        sendError(req, res, {
          statusCode: 503,
          code: 'TTS_UNAVAILABLE',
          message: 'Speech unavailable',
        });
    }
  });
  router.post(
    '/transcribe',
    rateLimit({
      windowMs: 60000,
      limit: z.coerce
        .number()
        .int()
        .positive()
        .parse(process.env.VOICE_REQUESTS_PER_MINUTE ?? 10),
      handler: (req, res) =>
        sendError(req, res, { statusCode: 429, code: 'BUSY', message: 'Try again later' }),
    }),
    handler,
  );
  return router;
}
