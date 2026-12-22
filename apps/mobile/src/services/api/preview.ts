import type { AxiosAdapter } from 'axios';
import type { Item } from '@/features/planner/model';

// Only preview reminders and their alert preference survive a reload.
type ReminderStore = { read: () => string | null; write: (value: string) => void };
export function createPreview(store?: ReminderStore): AxiosAdapter {
  const groups = new Map<string, Item[]>(
    ['tasks', 'repetitive-tasks', 'reminders', 'notes'].map((path) => [path, []]),
  );
  const settings = {
    displayName: null,
    email: null,
    language: 'en',
    defaultPriority: 'normal',
    defaultFilter: 'all',
    taskSort: 'newest',
    notificationsEnabled: true,
  };
  let next = Date.now();
  let loaded = false;
  function persist() {
    store?.write(
      JSON.stringify({
        reminders: groups.get('reminders'),
        enabled: settings.notificationsEnabled,
      }),
    );
  }
  return async (config) => {
    if (!loaded) {
      const raw = store?.read();
      if (raw) {
        const saved = JSON.parse(raw);
        groups.set('reminders', saved.reminders);
        settings.notificationsEnabled = saved.enabled;
      }
      loaded = true;
    }
    const reply = (data: unknown) => ({
      data: { data },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const [path, id, action] = config.url?.replace(/^\/api\/v1\//, '').split('/') ?? [];
    if (!path) throw Error('Unknown preview path');
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    if (path === 'profile' || path === 'preferences') {
      if (config.method === 'patch') {
        Object.assign(settings, body);
        persist();
      }
      return reply({ ...settings });
    }
    const table = groups.get(path === 'todo' ? 'tasks' : path);
    if (!table) throw Error('Service unavailable in offline preview');
    const now = new Date().toISOString();
    if (config.method === 'post') {
      const row = {
        id: 'preview-' + ++next,
        updatedAt: now,
        status: 'pending',
        priority: 'normal',
        isPinned: false,
        isPaused: false,
        isEnabled: true,
        ...(path === 'repetitive-tasks' ? { continuous: true, frequency: 'DAILY' } : {}),
        ...body,
      };
      table.unshift(row);
      if (path === 'reminders') persist();
      return reply({ ...row });
    }
    if (id) {
      const index = table.findIndex((r) => r.id === id);
      const row = table[index];
      if (!row) throw Error('Preview item missing');
      if (config.method === 'delete') {
        table.splice(index, 1);
        const reminders = groups.get('reminders')!;
        groups.set(
          'reminders',
          reminders.filter((r) => r.taskId !== id && r.recurringTaskId !== id),
        );
      } else if (config.method === 'patch') {
        Object.assign(row, body, { updatedAt: now });
        if (action === 'occurrences' && body.status === 'completed')
          row.occurrenceKey = new Date().toDateString();
      }
      if (config.method !== 'get') persist();
      return reply({ ...row });
    }
    let rows = table.map((row) => ({ ...row }));
    if (path === 'todo') {
      rows = rows.map((r) => ({ ...r, source: 'task', sourceId: r.id }));
      for (const rule of groups.get('repetitive-tasks')!) {
        if (!rule.isPaused)
          rows.push({
            ...rule,
            id: 'today-' + rule.id,
            source: 'occurrence',
            sourceId: rule.id,
            recurringTaskId: rule.id,
            status: rule.occurrenceKey === new Date().toDateString() ? rule.status : 'pending',
          });
      }
    }
    const total = rows.length,
      completed = rows.filter((r) => r.status === 'completed').length;
    const { offset = 0, limit = 20, search, status, filter, sort } = config.params ?? {};
    if (search)
      rows = rows.filter((r) =>
        [r.title, r.description, r.content].some((t) =>
          t?.toLowerCase().includes(search.toLowerCase()),
        ),
      );
    if (status) rows = rows.filter((r) => r.status === status);
    if (filter)
      rows = rows.filter(
        (r) =>
          (
            ({
              pinned: r.isPinned,
              unpinned: !r.isPinned,
              enabled: r.isEnabled,
              disabled: !r.isEnabled,
              active: !r.isPaused,
              paused: r.isPaused,
            }) as Record<string, boolean | undefined>
          )[filter],
      );
    const priorities = ['low', 'normal', 'high'];
    if (sort === 'title') rows.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'priority')
      rows.sort(
        (a, b) => priorities.indexOf(b.priority ?? '') - priorities.indexOf(a.priority ?? ''),
      );
    if (path === 'notes') rows.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
    return reply({
      items: rows.slice(offset, offset + limit),
      total,
      completed,
      hasMore: rows.length > offset + limit,
      hasScheduled: false,
    });
  };
}
