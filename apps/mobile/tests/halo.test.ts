import { expect, it } from 'vitest';
import { orbits, orbitPoint, taskProgress } from '../src/features/tasks/halo';
import { initializeI18n } from '../src/localization';

it.each([
  [0, 0, 'empty', 0, 0],
  [2, 0, 'ready', 0, 2],
  [2, 1, 'inProgress', 50, 1],
  [2, 2, 'done', 100, 0],
  [3, 1, 'inProgress', 33, 2],
  [500, 499, 'inProgress', 99, 1],
  [500, 1, 'inProgress', 1, 499],
  [1, 2, 'done', 100, 0],
  [3, -1, 'ready', 0, 3],
] as const)(
  'derives the state for %i tasks with %i complete',
  (total, completed, state, percent, remaining) => {
    expect(taskProgress(total, completed)).toMatchObject({ state, percent, remaining });
  },
);
it('uses the latest counts for completion, reopening, addition and deletion', () => {
  const changes = [
    [1, 0],
    [1, 1],
    [1, 0],
    [1, 1],
    [2, 1],
    [1, 1],
    [0, 0],
  ] as const;
  expect(changes.map(([total, completed]) => taskProgress(total, completed).percent)).toEqual([
    0, 100, 0, 100, 50, 100, 0,
  ]);
});
it('keeps both particles on their tilted ellipses and loops seamlessly', () => {
  for (const o of orbits) {
    const a = (o.angle * Math.PI) / 180;
    for (let i = 0; i <= 48; i++) {
      const { x, y } = orbitPoint(o, o.start + (o.direction * i) / 48);
      const u = x * Math.cos(a) + y * Math.sin(a),
        v = y * Math.cos(a) - x * Math.sin(a);
      expect((u / o.rx) ** 2 + (v / o.ry) ** 2).toBeCloseTo(1, 10);
    }
    const p = orbitPoint(o, o.start),
      q = orbitPoint(o, o.start + o.direction);
    expect(q.x).toBeCloseTo(p.x, 10);
    expect(q.y).toBeCloseTo(p.y, 10);
  }
});
it('resolves progress labels in English and Tamil', async () => {
  const i18n = await initializeI18n('en');
  for (const lng of ['en', 'ta']) {
    for (const count of [0, 1, 2]) {
      const label = i18n.t('screens.todo.progress', { lng, count, completed: 0 });
      expect(label).not.toMatch(/screens\.|{{/);
      expect(label).toContain('0');
    }
  }
});
