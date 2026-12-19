import type { TextStyle } from 'react-native';

const families = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;
type Face = keyof typeof families;
const weight: Record<Face, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',
};

const metrics = {
  mainTitle: ['semiBold', 32, 40, -1.2],
  secondaryTitle: ['semiBold', 26, 34, -0.8],
  sectionHeading: ['semiBold', 21, 28, -0.5],
  cardHeading: ['semiBold', 18, 24, -0.3],
  taskTitle: ['medium', 16, 23, -0.3],
  body: ['regular', 15, 23, 0],
  description: ['regular', 14, 21, 0],
  button: ['semiBold', 15, 22, 0],
  input: ['regular', 16, 24, 0],
  metadata: ['medium', 13, 19, 0],
  navigation: ['medium', 11, 16, 0],
  navigationActive: ['semiBold', 11, 16, 0],
  caption: ['regular', 12, 18, 0],
  progress: ['bold', 28, 36, -0.8],
} as const satisfies Record<string, readonly [Face, number, number, number]>;
export type TypographyVariant = keyof typeof metrics;

function makeStyles(system: boolean, tamil: boolean) {
  return Object.fromEntries(
    Object.entries(metrics).map(([key, [face, fontSize, lineHeight, letterSpacing]]) => [
      key,
      {
        ...(system ? { fontWeight: weight[face] } : { fontFamily: families[face] }),
        fontSize,
        lineHeight: tamil ? Math.max(lineHeight, Math.ceil(fontSize * 1.5)) : lineHeight,
        letterSpacing: tamil ? 0 : letterSpacing,
      },
    ]),
  ) as Record<TypographyVariant, TextStyle>;
}
export const typography = makeStyles(false, false);
const systemStyles = makeStyles(true, false);
const tamilStyles = makeStyles(true, true);
const mixedStyles = makeStyles(false, true);
const containsTamil = /[\u0B80-\u0BFF]/u;

// Keep mixed strings intact for shaping, selection and IME composition.
// The OS supplies missing glyphs in Inter runs, including inside TextInput.
export function textStyle(variant: TypographyVariant, text: string, interLoaded: boolean) {
  if (containsTamil.test(text)) {
    return interLoaded && /[a-z]/i.test(text) ? mixedStyles[variant] : tamilStyles[variant];
  }
  return interLoaded ? typography[variant] : systemStyles[variant];
}
