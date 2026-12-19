import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { sendSuccess } from '../../common/responses/api-response';
import { id, query, type Query } from './schema';
export const router: Router = Router();
export const paths: Record<string, Record<string, unknown>> = {};
function listParameters(path: string) {
  const param = (name: string, schema: Record<string, unknown>, description?: string) => ({
    name,
    in: 'query',
    schema,
    description,
  });
  const paging = [
    param('limit', { type: 'integer', minimum: 1, maximum: 100, default: 50 }),
    param('offset', { type: 'integer', minimum: 0, default: 0 }),
  ];
  const status = param('status', { type: 'string', enum: query.shape.status.unwrap().options });
  if (path === '/repetitive-tasks/:id/occurrences') return [...paging, status];
  const filters: Record<string, string[]> = {
    '/notes': ['pinned', 'unpinned'],
    '/reminders': ['enabled', 'disabled'],
    '/repetitive-tasks': ['active', 'paused'],
  };
  const values = filters[path];
  if (!values && path !== '/todo' && path !== '/tasks') return [];
  return [
    ...paging,
    param(
      'view',
      { type: 'string', enum: ['page'] },
      'Return items and hasMore instead of an array. To-Do includes total and completed. Repetitive tasks include hasScheduled.',
    ),
    param(
      'search',
      { type: 'string', maxLength: 255 },
      path === '/notes'
        ? 'Search title and content.'
        : 'Search title. With view=page also search description.',
    ),
    values ? param('filter', { type: 'string', enum: ['all', ...values] }) : status,
    ...(path === '/todo'
      ? [
          param('sort', {
            type: 'string',
            enum: query.shape.sort.unwrap().options,
            default: 'newest',
          }),
        ]
      : []),
  ];
}
export function route(
  method: 'get' | 'patch' | 'post' | 'delete',
  path: string,
  handler: RequestHandler,
  schema?: z.ZodType,
) {
  const name = '/api/v1' + path.replace(/:(\w+)/g, '{$1}');
  const parameters = Array.from(path.matchAll(/:(\w+)/g), (m) => ({
    name: m[1],
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  }));
  (paths[name] ??= {})[method] = {
    parameters: method === 'get' ? [...parameters, ...listParameters(path)] : parameters,
    requestBody: schema
      ? {
          required: true,
          content: {
            'application/json': {
              schema: z.toJSONSchema(schema, { io: 'input', target: 'openapi-3.0' }),
            },
          },
        }
      : undefined,
    responses: {
      [method === 'post' ? 201 : 200]: { description: 'Success envelope' },
      400: { description: 'Invalid input' },
      404: { description: 'Missing resource' },
      503: { description: 'Database unavailable' },
    },
  };
  router[method](path, handler);
}
export function resource<T extends z.ZodRawShape, S>(
  path: string,
  schema: z.ZodObject<T>,
  toggle: z.ZodType<S>,
  ops: {
    pageInfo?: () => Promise<Record<string, boolean>>;
    list: (q: Query) => Promise<unknown>;
    get: (key: string) => Promise<unknown>;
    create: (data: z.infer<z.ZodObject<T>>) => Promise<unknown>;
    update: (key: string, data: Partial<z.infer<z.ZodObject<T>>>) => Promise<unknown>;
    remove: (key: string) => Promise<unknown>;
    toggle: (key: string, data: S) => Promise<unknown>;
  },
  action = 'status',
) {
  const patch = schema.partial().refine((v) => Object.keys(v).length > 0);
  route('get', path, async (req, res) => {
    const q = query.parse(req.query);
    const result = await ops.list(q.view ? { ...q, limit: q.limit + 1 } : q);
    if (q.view && Array.isArray(result)) {
      sendSuccess(req, res, {
        items: result.slice(0, q.limit),
        hasMore: result.length > q.limit,
        ...(await ops.pageInfo?.()),
      });
    } else sendSuccess(req, res, result);
  });
  route(
    'post',
    path,
    async (req, res) => {
      sendSuccess(req, res, await ops.create(schema.parse(req.body)), 201);
    },
    schema,
  );
  const item = path + '/:id';
  route('get', item, async (req, res) => {
    sendSuccess(req, res, await ops.get(id.parse(req.params.id)));
  });
  route(
    'patch',
    item,
    async (req, res) => {
      sendSuccess(
        req,
        res,
        await ops.update(
          id.parse(req.params.id),
          patch.parse(req.body) as Partial<z.infer<z.ZodObject<T>>>,
        ),
      );
    },
    patch,
  );
  route('delete', item, async (req, res) => {
    await ops.remove(id.parse(req.params.id));
    sendSuccess(req, res, null);
  });
  route(
    'patch',
    item + '/' + action,
    async (req, res) => {
      sendSuccess(req, res, await ops.toggle(id.parse(req.params.id), toggle.parse(req.body)));
    },
    toggle,
  );
}
