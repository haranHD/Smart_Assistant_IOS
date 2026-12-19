import { paths } from '../modules/planner/routes';
import { API_ROUTES } from '@smart-note/contracts';

import { z } from 'zod';
import {
  audioByteLimit,
  language,
  types,
  result,
  readiness,
} from '../modules/voice-assistant/voice.schema';

const schema = (value: z.ZodType) => z.toJSONSchema(value, { target: 'openapi-3.0' });
const meta = z.object({ requestId: z.string(), timestamp: z.iso.datetime() });
function json(description: string, value: z.ZodType) {
  return { description, content: { 'application/json': { schema: schema(value) } } };
}
function success(data: z.ZodType) {
  return json('Successful response', z.object({ success: z.literal(true), data, meta }));
}
const failure = z.object({
  success: z.literal(false),
  error: meta.extend({ code: z.string(), message: z.string() }),
});
const problem = (description: string) => json(description, failure);
const guard =
  'Available outside production to loopback, the server’s own address and DEV_PHONE_IP.';
const errors = {
  403: {
    description: 'Client address not allowed',
    content: { 'text/plain': { schema: { type: 'string' } } },
  },
  429: problem('Request limit exceeded or speech service busy'),
  503: problem('Speech service or model unavailable'),
  504: problem('Speech request timed out'),
  default: problem('Speech provider error'),
};
const voicePaths = {
  '/api/v1/voice/health': {
    get: {
      tags: ['Voice'],
      summary: 'Check local speech engine readiness',
      description: guard,
      responses: { 200: success(readiness), ...errors },
    },
  },
  '/api/v1/voice/transcribe': {
    post: {
      tags: ['Voice'],
      summary: 'Transcribe one audio recording',
      description:
        guard +
        ' Two concurrent uploads per router. The default limit is 10 requests per minute per IP (VOICE_REQUESTS_PER_MINUTE). The engine defaults to 60 seconds per clip.',
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['audio', 'language'],
              additionalProperties: false,
              properties: {
                audio: {
                  type: 'string',
                  format: 'binary',
                  description: 'One non-empty audio file, maximum ' + audioByteLimit + ' bytes.',
                },
                language: schema(language),
              },
            },
            encoding: { audio: { contentType: [...types].join(', ') } },
          },
        },
      },
      responses: {
        200: success(result),
        400: problem('Invalid multipart data, invalid language or empty recording'),
        413: problem('Recording too large or too long'),
        415: problem('Unsupported audio type or invalid audio'),
        422: problem('No speech detected'),
        ...errors,
      },
    },
  },
};

export function createOpenApiSpec(environment: string) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Smart Note Assistant API',
      version: '0.2.0',
      description: 'Modular monolithic REST API for Smart Note Assistant (Phase 2 local planner).',
    },
    servers: [
      {
        url: '/',
        description: 'Current API host',
      },
    ],
    tags: [
      {
        name: 'Health',
        description: 'Service liveness and PostgreSQL readiness endpoints',
      },
    ],
    paths: {
      ...(environment === 'production' ? {} : { ...paths, ...voicePaths }),
      [API_ROUTES.HEALTH]: {
        get: {
          tags: ['Health'],
          summary: 'Liveness check',
          description: 'Confirms the Express backend process is running.',
          responses: {
            '200': {
              description: 'API process is healthy',
            },
          },
        },
      },
      [API_ROUTES.HEALTH_READY]: {
        get: {
          tags: ['Health'],
          summary: 'Readiness check',
          description: 'Verifies whether the PostgreSQL database connection is available.',
          responses: {
            '200': {
              description: 'API and PostgreSQL database are ready',
            },
            '503': {
              description: 'PostgreSQL database is unavailable',
            },
          },
        },
      },
    },
  } as const;
}
