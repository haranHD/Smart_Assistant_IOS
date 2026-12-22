import axios from 'axios';
import { expect, it } from 'vitest';
import { createPreview } from '../src/services/api/preview';
it('keeps preview reminders and notification preferences across restarts', async () => {
  let raw: string | null = null;
  const open = () =>
    axios.create({
      adapter: createPreview({
        read: () => raw,
        write: (value) => {
          raw = value;
        },
      }),
    });
  const client = open();
  expect((await client.get('/api/v1/preferences')).data.data.notificationsEnabled).toBe(true);
  const path = '/api/v1/reminders';
  const item = (
    await client.post(path, {
      title: 'Preview',
      remindAt: new Date(Date.now() + 120000).toISOString(),
    })
  ).data.data;
  await client.patch('/api/v1/preferences', { notificationsEnabled: false });
  const next = open();
  expect((await next.get(path)).data.data.items).toEqual([item]);
  expect((await next.get('/api/v1/preferences')).data.data.notificationsEnabled).toBe(false);
  await next.delete(path + '/' + item.id);
  expect((await open().get(path)).data.data.items).toEqual([]);
});
it('supports local planner changes without account or voice API access', async () => {
  const local = axios.create({ adapter: createPreview() });
  for (const path of ['tasks', 'notes', 'repetitive-tasks', 'reminders']) {
    const url = '/api/v1/' + path;
    const {
      data: { data: item },
    } = await local.post(url, { title: 'Preview' });
    await local.patch(url + '/' + item.id, { title: 'Updated' });
    expect((await local.get(url)).data.data.items[0].title).toBe('Updated');
    if (path === 'repetitive-tasks') {
      const row = (await local.get('/api/v1/todo')).data.data.items[0];
      await local.patch(url + '/' + item.id + '/occurrences/' + row.id + '/status', {
        status: 'completed',
      });
      expect((await local.get('/api/v1/todo')).data.data.completed).toBe(1);
    }
    await local.delete(url + '/' + item.id);
    expect((await local.get(url)).data.data.items).toEqual([]);
  }
  await expect(local.post('/api/v1/voice/transcribe')).rejects.toThrow();
  await expect(local.get('/api/v1/auth/sessions')).rejects.toThrow();
});
