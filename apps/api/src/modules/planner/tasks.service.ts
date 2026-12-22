import { db, key, scope, page, search } from './repository';
import { resource } from './controller';
import { task, status } from './schema';
export const completion = (status: 'pending' | 'completed') => ({
  status,
  completedAt: status === 'completed' ? new Date() : null,
});
resource('/tasks', task, status, {
  list: (q) => db.task.findMany({ ...page(q), where: { ...search(q), status: q.status } }),
  get: (id) => db.task.findUniqueOrThrow({ where: key(id) }),
  create: (data) => db.task.create({ data: { ...data, ...scope } }),
  update: (id, data) => db.task.update({ where: key(id), data }),
  remove: (id) => db.task.delete({ where: key(id) }),
  toggle: (id, data) => db.task.update({ where: key(id), data: completion(data.status) }),
});
