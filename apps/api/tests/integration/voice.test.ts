import express from 'express';
import request from 'supertest';
import { it, expect, vi } from 'vitest';
import { voiceRouter } from '../../src/modules/voice-assistant/voice.routes';
it('validates speech requests and masks upstream failures', async () => {
  const speak = vi.fn().mockResolvedValueOnce({ wav: 'UklG' }).mockRejectedValue(Error('secret'));
  const client = request(express().use(express.json()).use(voiceRouter(undefined, speak)));
  const body = { language: 'ta', voice: 'narrator', pace: 1, text: 'சரி' };
  await client
    .post('/synthesize')
    .send({ ...body, pace: 5 })
    .expect(400);
  await client
    .post('/synthesize')
    .send({ ...body, text: 'x'.repeat(301) })
    .expect(400);
  expect(speak).not.toHaveBeenCalled();
  await client.post('/synthesize').send(body).expect('Cache-Control', 'no-store').expect(200);
  const failure = await client.post('/synthesize').send(body).expect(503);
  expect(failure.text).not.toContain('secret');
});
it('validates multipart and forwards only the speech contract', async () => {
  const mock = vi.fn().mockResolvedValue({
    text: 'தமிழ்',
    detectedLanguage: 'ta',
    languageProbability: null,
    audioDurationSeconds: 1,
    processingTimeMs: 42,
  });
  const client = request(express().use(voiceRouter(mock)));
  const upload = (language: string, name = 'test.wav') =>
    client
      .post('/transcribe')
      .field('language', language)
      .attach('audio', Buffer.from('test'), name);
  await upload('fr').expect(400);
  await upload('en', 'test.pdf').expect(415);
  await client.post('/transcribe').field('language', 'ta').expect(400);
  expect(mock).not.toHaveBeenCalled();
  expect((await upload('ta').expect(200)).body.data.text).toBe('தமிழ்');
  await upload('hi').expect(400);
  mock.mockRejectedValueOnce(Error());
  await upload('auto').expect(503);
  mock.mockResolvedValueOnce({ ready: true, loadMs: 100 });
  await client.get('/health').expect(200);
});
