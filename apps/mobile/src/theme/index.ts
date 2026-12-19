import { createContext, useContext } from 'react';
import { lightColors, type ThemeColors } from './colors';
import { layout, radii, spacing, typography } from './tokens';

export interface AppTheme {
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  layout: typeof layout;
}

export const ScreenColors = createContext<ThemeColors>(lightColors);
export function useAppTheme(): AppTheme {
  return {
    colors: useContext(ScreenColors),
    spacing,
    radii,
    typography,
    layout,
  };
}

export { lightColors, spacing, radii, typography, layout };

export { shadows } from './shadows';
export type { TypographyVariant } from './typography';
export { taskColors, navigationColors, priorityTone } from './colors';
