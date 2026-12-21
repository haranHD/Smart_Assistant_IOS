export const navigationColors = {
  surface: '#FFFFFF',
  border: '#D9E3EC',
  inactive: '#253C50',
  todo: { background: '#DCE8F2', active: '#466A84' },
  repetitive: { background: '#E5EDE5', active: '#526B58' },
  details: { background: '#F2EBE1', active: '#897153' },
  reminder: { background: '#EDE8F5', active: '#716286' },
} as const;

export const lightColors = {
  primary: navigationColors.todo.active,
  voiceAction: navigationColors.todo.active,
  track: '#B9CDDD',
  accent: navigationColors.todo.active,
  danger: '#913F40',
  primaryPressed: '#283D52',
  background: '#EFF4F8',
  surface: navigationColors.surface,
  white: navigationColors.surface,
  surfaceSecondary: '#F6F9FC',
  textPrimary: navigationColors.inactive,
  textSecondary: '#64748B',
  muted: '#666E77',
  border: navigationColors.border,
  controlOutline: '#64748B',
  divider: navigationColors.border,
  settingsTint: navigationColors.todo.background,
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

export const taskColors = lightColors;
export const priorityColors = {
  high: { background: lightColors.surfaceSecondary, active: lightColors.errorText },
  normal: navigationColors.todo,
  low: navigationColors.repetitive,
};
export const priorityTone = (priority?: string) =>
  priorityColors[priority === 'high' || priority === 'low' ? priority : 'normal'];
