export function taskProgress(total: number, completed: number) {
  const count = Math.max(0, total);
  const finished = Math.min(count, Math.max(0, completed));
  const remaining = count - finished;
  const fraction = count ? finished / count : 0;
  const state = !count ? 'empty' : !finished ? 'ready' : remaining ? 'inProgress' : 'done';
  return { count, finished, remaining, fraction, state, percent: percentOf(fraction) };
}

// Only an exact endpoint should display 0% or 100%, even on very long lists.
export function percentOf(fraction: number) {
  'worklet';
  return fraction <= 0
    ? 0
    : fraction >= 1
      ? 100
      : Math.max(1, Math.min(99, Math.round(fraction * 100)));
}

export const orbits = [
  { rx: 65, ry: 31, angle: -32, period: 8000, direction: 1, start: 0.97, dot: 5 },
  { rx: 64, ry: 29, angle: 34, period: 12000, direction: -1, start: 0.47, dot: 4 },
] as const;
export type Orbit = (typeof orbits)[number];

export function orbitPoint(orbit: Orbit, turns: number) {
  'worklet';
  const phase = 2 * Math.PI * turns;
  const tilt = (orbit.angle * Math.PI) / 180;
  const x = orbit.rx * Math.cos(phase);
  const y = orbit.ry * Math.sin(phase);
  return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) };
}
