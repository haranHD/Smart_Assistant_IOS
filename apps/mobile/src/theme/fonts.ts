import { createContext, useContext } from 'react';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { textStyle, type TypographyVariant } from './typography';

export const bundledFonts = { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold };
export const InterReady = createContext(false);
export function useTextStyle(variant: TypographyVariant, text: string) {
  return textStyle(variant, text, useContext(InterReady));
}
