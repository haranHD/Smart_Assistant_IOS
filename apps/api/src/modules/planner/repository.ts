import { getPrismaClient } from '../../database/prisma';
import type { Query } from './schema';
export const db = getPrismaClient();
export const ownerId = 'development';
export const scope = { ownerId };
export const key = (id: string) => ({ id, ownerId });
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
