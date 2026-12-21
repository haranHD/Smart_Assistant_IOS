import { lightColors, navigationColors } from './colors';

export const glass = {
  card: 'rgba(255,255,255,0.91)',
  input: 'rgba(255,255,255,0.96)',
  row: '#FCFDFF',
  panel: 'rgba(201,222,239,0.76)',
  progress: 'rgba(205,226,243,0.85)',
  sheet: 'rgba(246,249,252,0.97)',
  header: 'rgba(239,244,248,0.88)',
  edge: 'rgba(153,181,203,0.4)',
  rim: 'rgba(255,255,255,0.92)',
  buttonRim: 'rgba(255,255,255,0.35)',
  scrim: 'rgba(25,45,64,0.32)',
  shadow: {
    shadowColor: lightColors.textPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.065,
    shadowRadius: 7,
    elevation: 2,
  },
};

export const opaque = {
  card: lightColors.surface,
  input: lightColors.surface,
  progress: navigationColors.todo.background,
  panel: navigationColors.todo.background,
  sheet: lightColors.surfaceSecondary,
  header: lightColors.background,
};
