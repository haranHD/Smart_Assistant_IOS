// Standalone speech-only process. No database, planner, account or signing credentials.
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { randomBytes, createCipheriv, createDecipheriv } = require('node:crypto');
const { isIPv4 } = require('node:net');
const {
  localProvider,
  recognize,
  SpeechFailure,
} = require('../dist/modules/voice-assistant/voice.service.js');

function speechPreview(phone, key, provider = localProvider) {
  if (!isIPv4(phone) || key.length !== 16) throw Error('Invalid pairing configuration');
  const app = express();
  const challenges = new Map();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.socket.remoteAddress?.replace(/^::ffff:/, '') !== phone || req.headers.origin)
      return res.sendStatus(403);
    return next();
  });
  app.use(rateLimit({ windowMs: 60000, limit: 24, standardHeaders: true, legacyHeaders: false }));
  app.get('/challenge', (_req, res) => {
    for (const [id, end] of challenges) if (end < Date.now()) challenges.delete(id);
    const id = randomBytes(16).toString('hex');
    challenges.set(id, Date.now() + 60000);
    res.json({ id });
  });
  app.post(
    '/speech',
    express.text({ type: 'text/plain', limit: '14mb', inflate: false }),
    async (req, res) => {
      const { id, language } = req.query;
      const end = challenges.get(id);
      challenges.delete(id);
      if (
        !end ||
        end < Date.now() ||
        !['ta', 'en', 'auto', 'valluvar', 'hema', 'ljspeech'].includes(language) ||
        typeof req.body !== 'string'
      )
        return res.sendStatus(401);
      const packet = Buffer.from(req.body, 'base64');
      if (packet.length <= 28 || packet.length > 10485760 + 28) return res.sendStatus(413);
      let audio;
      try {
        const decipher = createDecipheriv('aes-128-gcm', key, packet.subarray(0, 12));
        decipher.setAAD(Buffer.from('audio:' + id + ':' + language));
        decipher.setAuthTag(packet.subarray(-16));
        audio = Buffer.concat([decipher.update(packet.subarray(12, -16)), decipher.final()]);
      } catch {
        return res.sendStatus(401);
      }
      const controller = new AbortController();
      res.on('close', () => controller.abort());
      let result;
      try {
        if (language === 'valluvar' || language === 'hema' || language === 'ljspeech') {
          if (audio.length > 1200) return res.sendStatus(413);
          const response = await fetch('http://127.0.0.1:8001/preview-speech/' + language, {
            method: 'POST',
            body: audio,
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(22000)]),
          });
          if (!response.ok) throw Error('Speech unavailable');
          result = { data: await response.json() };
        } else {
          const form = new FormData();
          form.append('language', language);
          form.append('audio', new Blob([audio], { type: 'audio/mp4' }), 'clip.m4a');
          result = { data: await recognize(provider, controller.signal, form) };
        }
      } catch (e) {
        result =
          e instanceof SpeechFailure
            ? { status: e.status, code: e.message }
            : { status: 503, code: 'SERVICE_UNAVAILABLE' };
      }
      if (res.destroyed) return;
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-128-gcm', key, iv);
      cipher.setAAD(Buffer.from('result:' + id + ':' + packet.subarray(0, 12).toString('base64')));
      const payload = Buffer.concat([
        iv,
        cipher.update(JSON.stringify(result), 'utf8'),
        cipher.final(),
        cipher.getAuthTag(),
      ]);
      res.json({ sealed: payload.toString('base64') });
    },
  );
  return app;
}
module.exports = { speechPreview };
if (require.main === module) {
  const { DEV_PHONE_IP, DEV_API_IP, VOICE_PREVIEW_KEY } = process.env;
  if (
    process.env.NODE_ENV !== 'development' ||
    !isIPv4(DEV_API_IP) ||
    DEV_API_IP === '0.0.0.0' ||
    !/^[0-9a-f]{32}$/.test(VOICE_PREVIEW_KEY)
  )
    throw Error('Development only');
  const server = speechPreview(DEV_PHONE_IP, Buffer.from(VOICE_PREVIEW_KEY, 'hex')).listen(
    58479,
    DEV_API_IP,
  );
  server.requestTimeout = 30000;
  setTimeout(() => server.close(), 8 * 60 * 60 * 1000).unref();
}
