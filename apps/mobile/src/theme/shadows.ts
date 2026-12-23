import { lightColors } from './colors';

export const shadows = {
  voiceAction: {
    shadowColor: lightColors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;
