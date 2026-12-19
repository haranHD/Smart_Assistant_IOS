import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { apiClient } from '@/services/api/client';
import type { Item } from './model';

const size = 20;
type Page = {
  items: Item[];
  hasMore: boolean;
  total?: number;
  completed?: number;
  hasScheduled?: boolean;
};
type Options = { search?: string; filter?: string; sort?: string };

export function pageQuery(path: string, index: number, options: Options = {}) {
  const { search, filter, sort } = options;
  const params = {
    view: 'page',
    offset: index * size,
    limit: size,
    search: search || undefined,
    filter: path !== 'todo' && filter !== 'all' ? filter : undefined,
    status: path === 'todo' && filter !== 'all' ? filter : undefined,
    sort,
  };
  return {
    queryKey: ['planner', path, params] as const,
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      const { data } = await apiClient.get<{ data: Page }>('/api/v1/' + path, { params, signal });
      return data.data;
    },
    retry: false,
  };
}

// Notification reconciliation needs the complete set, including off-screen reminders.
// Only reuse a page just refreshed by this mutation's invalidation.
export async function list(path: 'reminders', client?: QueryClient) {
  const rows: Item[] = [];
  for (let index = 0; ; index++) {
    const request = pageQuery(path, index);
    const active = client?.getQueryCache().find({ queryKey: request.queryKey, type: 'active' });
    const page =
      active?.state.status === 'success' && !active.state.isInvalidated
        ? (active.state.data as Page)
        : await request.queryFn({ signal: new AbortController().signal });
    rows.push(...page.items);
    if (!page.hasMore) return rows;
  }
}

export function useList(path: string, enabled = true, options: Options = {}) {
  const scope = JSON.stringify([enabled, path, options.search, options.filter, options.sort]);
  const [position, move] = useState({ scope, index: 0 });
  const index = position.scope === scope ? position.index : 0;
  const setPage = (index: number) => move({ scope, index });
  const query = useQuery({
    ...pageQuery(path, index, options),
    enabled,
    refetchOnMount: path === 'todo' ? 'always' : true,
    refetchInterval: path === 'todo' ? 120000 : false,
  });
  useEffect(() => {
    if (position.scope !== scope) move({ scope, index: 0 });
    else if (index > 0 && query.data?.items.length === 0 && !query.isFetching)
      move({ scope, index: index - 1 });
  }, [scope, position.scope, index, query.data, query.isFetching]);
  return { query, index, setPage, offset: index * size };
}
export function useTask(path: 'tasks' | 'repetitive-tasks', id?: string) {
  return useQuery({
    queryKey: ['planner', path, id],
    enabled: !!id,
    retry: false,
    queryFn: async () =>
      (await apiClient.get<{ data: Item }>('/api/v1/' + path + '/' + encodeURIComponent(id!))).data
        .data,
  });
}
export function useSave() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      method,
      path,
      data,
    }: {
      method: 'post' | 'patch' | 'delete';
      path: string;
      data?: unknown;
    }) => {
      await apiClient.request({ method, url: '/api/v1/' + path, data });
    },
    onSuccess: (_, variables) => {
      const resource = variables.path.split('/')[0];
      const affected = new Set([resource]);
      if (resource === 'tasks' || resource === 'repetitive-tasks') {
        affected.add('todo');
        affected.add('reminders');
      }
      return client.invalidateQueries({
        queryKey: ['planner'],
        predicate: (q) => affected.has(String(q.queryKey[1]).split('/')[0]!),
      });
    },
  });
}
