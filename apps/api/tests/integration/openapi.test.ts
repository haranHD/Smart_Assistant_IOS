import { it, expect } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { createApp } from '../../src/app';
import { createOpenApiSpec } from '../../src/config/openapi';
import { API_ROUTES } from '@smart-note/contracts';
import { PrismaHealthRepository } from '../../src/modules/health/health.repository';
import { db } from '../../src/modules/planner/repository';
import { types } from '../../src/modules/voice-assistant/voice.schema';

it('serves guarded voice contracts in development only', async () => {
  const app = createApp({
    environment: 'development',
    healthRepository: new PrismaHealthRepository(db),
    logger: pino({ level: 'silent' }),
    corsOrigins: [],
    rateLimitWindowMs: 60000,
    rateLimitMaxRequests: 100,
  });
  const { body } = await request(app)
    .get(API_ROUTES.DOCS + '.json')
    .expect(200);
  const root = '/api/v1/voice/';
  const health = body.paths[root + 'health'].get;
  const post = body.paths[root + 'transcribe'].post;
  const form = post.requestBody.content['multipart/form-data'];
  expect(form.schema.required).toEqual(['audio', 'language']);
  expect(form.schema.properties.language.enum).toEqual(['en', 'ta', 'auto']);
  expect(form.schema.properties.audio.format).toBe('binary');
  expect(form.encoding.audio.contentType.split(', ')).toEqual([...types]);
  const response = (op: typeof post) =>
    op.responses[200].content['application/json'].schema.properties.data;
  expect(response(health).required).toEqual(['ready', 'loadMs']);
  expect(response(post).required).toEqual([
    'text',
    'detectedLanguage',
    'languageProbability',
    'audioDurationSeconds',
    'processingTimeMs',
  ]);
  expect(response(post).properties.languageProbability.nullable).toBe(true);
  for (const code of [400, 403, 413, 415, 422, 429, 503, 504])
    expect(post.responses[code]).toBeDefined();
  const production = createOpenApiSpec('production');
  for (const name of ['health', 'transcribe'])
    expect(Object.keys(production.paths)).not.toContain(root + name);
});

it('documents only effective query parameters for each list', () => {
  const paths: Record<string, unknown> = createOpenApiSpec('development').paths;
  const lists: Record<string, string[]> = {
    tasks: ['search', 'view', 'status'],
    todo: ['search', 'view', 'status', 'sort'],
    notes: ['search', 'view', 'filter'],
    reminders: ['search', 'view', 'filter'],
    'repetitive-tasks': ['search', 'view', 'filter'],
    'repetitive-tasks/{id}/occurrences': ['status'],
  };
  for (const [path, op] of Object.entries(paths)) {
    const get = (
      op as { get?: { parameters?: { name: string; in: string; schema: { enum?: string[] } }[] } }
    ).get;
    if (!get) continue;
    const params = get.parameters?.filter((p) => p.in === 'query') ?? [];
    const key = path.replace('/api/v1/', '');
    const keys = lists[key];
    expect(params.map((p) => p.name).sort(), path).toEqual(
      keys ? ['limit', 'offset', ...keys].sort() : [],
    );
    if (keys) delete lists[key];
    const filters: Record<string, string[]> = {
      notes: ['all', 'pinned', 'unpinned'],
      reminders: ['all', 'enabled', 'disabled'],
      'repetitive-tasks': ['all', 'active', 'paused'],
    };
    expect(params.find((p) => p.name === 'filter')?.schema.enum).toEqual(filters[key]);
  }
  expect(lists).toEqual({});
});
