import { it, expect } from 'vitest';
import { applies, instant, localStamp } from '../../src/modules/planner/recurrence';
const rule = {
  frequency: 'MONTHLY' as const,
  interval: 1,
  startDate: new Date('2024-01-31'),
  endDate: null,
  isPaused: false,
  weekdays: [4],
};
it('clamps to month end and returns to anchor', () => {
  for (const d of ['2024-02-29', '2024-03-31', '2025-02-28'])
    expect(applies(rule, new Date(d))).toBe(true);
  expect(applies({ ...rule, frequency: 'WEEKLY' }, new Date('2024-02-01'))).toBe(true);
  expect(applies({ ...rule, frequency: 'WEEKLY' }, new Date('2024-02-02'))).toBe(false);
});
it('resolves local midnight and DST gaps', () => {
  expect(localStamp(new Date('2025-01-01T18:31Z'), 'Asia/Kolkata')).toBe('2025-01-02T00:01');
  expect(instant('2025-03-09', '02:30', 'America/New_York').toISOString()).toBe(
    '2025-03-09T07:30:00.000Z',
  );
});

it('keeps future intervals independent of occurrence completion', () => {
  const custom = { ...rule, frequency: 'CUSTOM' as const, interval: 3 };
  expect(applies(custom, new Date('2024-02-02'))).toBe(false);
  expect(applies(custom, new Date('2024-02-03'))).toBe(true);
  expect(applies({ ...custom, isPaused: true }, new Date('2024-02-03'))).toBe(false);
});
