import { lightColors, navigationColors } from './colors';

function tint(hex: string, opacity: number) {
  const rgb = parseInt(hex.slice(1), 16);
  return 'rgba(' + [rgb >> 16, (rgb >> 8) & 255, rgb & 255, opacity].join(',') + ')';
}

export const glass = {
  tabShadow: tint(lightColors.textPrimary, 0.12),
  cardShadow: tint(lightColors.textPrimary, 0.065),
  card: tint(lightColors.surface, 0.91),
  input: tint(lightColors.surface, 0.96),
  row: lightColors.surface,
  panel: tint(lightColors.surfaceSecondary, 0.76),
  progress: tint(lightColors.surfaceSecondary, 0.85),
  sheet: tint(lightColors.background, 0.97),
  header: tint(lightColors.background, 0.88),
  edge: tint(lightColors.border, 0.4),
  rim: tint(lightColors.surface, 0.92),
  buttonRim: tint(lightColors.surface, 0.35),
  microphone: tint(lightColors.voiceAction, 0.88),
  scrim: tint(lightColors.textPrimary, 0.32),
  shadow: {
    shadowColor: lightColors.textPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.065,
    shadowRadius: 7,
    elevation: 2,
  },
};

export const opaque = {
  microphone: lightColors.voiceAction,
  card: lightColors.surface,
  input: lightColors.surface,
  progress: navigationColors.todo.background,
  panel: navigationColors.todo.background,
  sheet: lightColors.background,
  header: lightColors.background,
};
