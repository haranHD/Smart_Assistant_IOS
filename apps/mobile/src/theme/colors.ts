import azure from './azure.json';

const tab = { background: azure.ice, active: azure.active } as const;

export const navigationColors = {
  surface: azure.white,
  border: azure.border,
  inactive: azure.text,
  todo: tab,
  repetitive: tab,
  details: tab,
  reminder: tab,
} as const;

export const lightColors = {
  primary: azure.primary,
  voiceAction: azure.primary,
  track: azure.track,
  accent: azure.accent,
  danger: '#913F40',
  primaryPressed: azure.active,
  background: azure.background,
  surface: azure.white,
  white: azure.white,
  surfaceSecondary: azure.ice,
  textPrimary: azure.text,
  textSecondary: azure.secondary,
  // Increased contrast for small secondary labels on tinted surfaces.
  muted: '#56667D',
  border: azure.border,
  controlOutline: azure.secondary,
  divider: azure.border,
  settingsTint: azure.ice,
  authCard: azure.white + 'ED',
  authError: '#923B40',
  success: '#59755F',
  successBackground: '#E5EDE5',
  successText: '#405B47',
  warning: '#96784C',
  warningBackground: '#F2EBE1',
  warningText: '#73572F',
  error: '#B65C5C',
  errorBackground: '#F8E9E7',
  errorText: '#913F40',
};
export type ThemeColors = Record<keyof typeof lightColors, string>;

export const switchTrack = { false: azure.secondary, true: azure.primary };
export const taskColors = lightColors;
export const priorityColors = {
  high: { background: '#F6F9FC', active: lightColors.errorText },
  normal: { background: '#DCE8F2', active: '#466A84' },
  low: { background: lightColors.successBackground, active: '#526B58' },
};
export const priorityTone = (priority?: string) =>
  priorityColors[priority === 'high' || priority === 'low' ? priority : 'normal'];
