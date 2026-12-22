import express from 'express';
import request from 'supertest';
import { it, expect, vi } from 'vitest';
import { voiceRouter } from '../../src/modules/voice-assistant/voice.routes';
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
