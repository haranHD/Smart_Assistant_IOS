import { z } from 'zod';
import { db, key, literalSearch, page, scope } from './repository';
import { resource } from './controller';
import { base } from './schema';
const pin = z.strictObject({ isPinned: z.boolean() });
export const note = z.strictObject({
  ...base,
  content: z.string().max(100000),
  isPinned: z.boolean().optional(),
});
resource(
  '/notes',
  note,
  pin,
  {
    list: (q) => {
      const contains = {
        contains: q.view ? literalSearch(q.search) : q.search,
        mode: 'insensitive' as const,
      };
      return db.note.findMany({
        ...page(q),
        orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }, { id: 'asc' }],
        where: {
          ...scope,
          isPinned: q.filter === 'pinned' ? true : q.filter === 'unpinned' ? false : undefined,
          OR: q.search ? [{ title: contains }, { content: contains }] : undefined,
        },
      });
    },
    get: (id) => db.note.findUniqueOrThrow({ where: key(id) }),
    create: (data) => db.note.create({ data: { ...data, ...scope } }),
    update: (id, data) => db.note.update({ where: key(id), data }),
    remove: (id) => db.note.delete({ where: key(id) }),
    toggle: (id, data) => db.note.update({ where: key(id), data }),
  },
  'pin',
);
