import { AsyncLocalStorage } from 'node:async_hooks';
import { getPrismaClient } from '../../database/prisma';
import type { Query } from './schema';
export const db: ReturnType<typeof getPrismaClient> = getPrismaClient();
export const authenticatedUser = new AsyncLocalStorage<string>();
export const scope = {
  get ownerId() {
    const id = authenticatedUser.getStore();
    if (!id) throw new Error('Missing authenticated owner');
    return id;
  },
};
export const key = (id: string) => ({ id, ...scope });
export function literalSearch(value?: string) {
  return value?.replace(/[\\%_]/g, (char) => '\\' + char);
}
export function search(q: Query) {
  if (q.view && q.search) {
    const contains = { contains: literalSearch(q.search), mode: 'insensitive' as const };
    return { ...scope, OR: [{ title: contains }, { description: contains }] };
  }
  return { ...scope, title: { contains: q.search, mode: 'insensitive' as const } };
}
export const page = (q: Query) => ({
  take: q.limit,
  skip: q.offset,
  orderBy: [{ updatedAt: 'desc' as const }, { id: 'asc' as const }],
});
