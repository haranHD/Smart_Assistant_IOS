import { useSession } from '../src/services/api/session';
import { it, expect } from 'vitest';
import { apiClient } from '../src/services/api/client';
import { list } from '../src/features/planner/hooks';
import { initial, paths, payload, state, type Item } from '../src/features/planner/model';
it.runIf(process.env.PLANNER_LIVE === '1')(
  'mobile payloads and Axios against local Express and PostgreSQL',
  async () => {
    expect(apiClient.defaults.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    const login = await apiClient.post(
      '/api/v1/auth/development',
      { account: 'beta', code: process.env.SNA_LIVE_CODE },
      { headers: { Origin: 'http://localhost:8081', 'X-SNA-Web': '1' } },
    );
    useSession.setState({ current: login.data });
    try {
      for (const kind of ['todo', 'repetitive', 'details', 'reminder'] as const) {
        const title = crypto.randomUUID();
        const form = {
          ...initial(),
          title,
          description: '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd English',
        };
        const path = paths[kind];
        const url = '/api/v1/' + path;
        const item: Item = (await apiClient.post(url, payload(kind, form))).data.data;
        try {
          const row = (await list(kind === 'todo' ? 'todo' : path)).find((r) => r.id === item.id)!;
          expect(initial(row).description).toBe(form.description);
          await apiClient.patch(
            url + '/' + row.id,
            payload(kind, { ...initial(row), title: title + ' updated' }, true),
          );
          if (kind === 'repetitive') {
            const current = async () => (await list('todo')).filter((r) => r.sourceId === row.id);
            const items = await current();
            expect(items).toMatchObject([
              { title: title + ' updated', source: 'occurrence', status: 'pending' },
            ]);
            const action = state('todo', items[0]!);
            await apiClient.patch('/api/v1/' + action.path, action.body);
            expect(await current()).toMatchObject([{ status: 'completed' }]);
            expect((await apiClient.get(url + '/' + row.id)).data.data.isPaused).toBe(false);
            continue;
          }
          const toggle = state(kind, row);
          await apiClient.patch('/api/v1/' + toggle.path, toggle.body);
          expect(state(kind, (await apiClient.get(url + '/' + row.id)).data.data).active).toBe(
            !toggle.active,
          );
        } finally {
          await apiClient.delete(url + '/' + item.id);
        }
      }
    } finally {
      await apiClient.post('/api/v1/auth/logout');
    }
  },
  30000,
);
