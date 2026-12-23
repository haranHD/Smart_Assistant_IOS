export const limitMs = 59000;
export const bars = 32;
export function meterHeight(db: number) {
  if (!Number.isFinite(db)) return 2;
  const level = Math.max(0, Math.min(1, (db + 60) / 60));
  return 2 + Math.round(34 * level * level);
}
export function clockLabel(milliseconds: number) {
  const seconds = Math.floor(Math.max(0, Math.min(milliseconds, limitMs)) / 1000);
  return '00:' + String(seconds).padStart(2, '0');
}
