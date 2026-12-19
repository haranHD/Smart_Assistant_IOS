export const navigationColors = {
  surface: '#FFFFFF',
  border: '#E8E6E1',
  inactive: '#626B73',
  todo: { background: '#E8EEF5', active: '#344B63' },
  repetitive: { background: '#E5EDE5', active: '#526B58' },
  details: { background: '#F2EBE1', active: '#897153' },
  reminder: { background: '#EDE8F5', active: '#716286' },
} as const;

export const lightColors = {
  primary: navigationColors.todo.active,
  voiceAction: '#334E68',
  accent: navigationColors.todo.active,
  danger: '#913F40',
  primaryPressed: '#283D52',
  background: '#F8F7F4',
  surface: navigationColors.surface,
  white: navigationColors.surface,
  surfaceSecondary: '#F1F0EC',
  textPrimary: '#262B30',
  textSecondary: '#626B73',
  muted: '#666E77',
  border: navigationColors.border,
  controlOutline: '#626B73',
  divider: '#E5E5E0',
  settingsTint: '#EDF0F3',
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

export const slateLight = {
  ...lightColors,
  background: '#F3F6F9',
  border: '#D2DAE4',
  textPrimary: '#182230',
  textSecondary: '#586779',
  surfaceSecondary: navigationColors.todo.background,
  track: 'rgba(255, 255, 255, 0.22)',
};

export const taskColors = lightColors;
export const priorityColors = {
  high: { background: lightColors.surfaceSecondary, active: lightColors.errorText },
  normal: navigationColors.todo,
  low: navigationColors.repetitive,
};
export const priorityTone = (priority?: string) =>
  priorityColors[priority === 'high' || priority === 'low' ? priority : 'normal'];
