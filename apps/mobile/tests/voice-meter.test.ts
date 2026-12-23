import { it, expect } from 'vitest';
import { meterHeight, clockLabel, limitMs } from '../src/features/voice-assistant/meter';

it('renders measured levels and bounds silence, invalid and clipped samples', () => {
  expect([-Infinity, -90, -60, -30, 0, 6, NaN].map(meterHeight)).toEqual([2, 2, 2, 11, 36, 36, 2]);
});
it('uses elapsed recorder milliseconds up to the actual stop timer', () => {
  expect([0, 999, 1000, 9876, limitMs, 65000].map(clockLabel)).toEqual([
    '00:00',
    '00:00',
    '00:01',
    '00:09',
    '00:59',
    '00:59',
  ]);
});
