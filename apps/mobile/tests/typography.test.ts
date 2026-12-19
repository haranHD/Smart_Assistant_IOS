import { describe, expect, it } from 'vitest';
import { textStyle, typography } from '../src/theme/typography';

describe('Inter typography', () => {
  it('uses only the four bundled faces and no conflicting weights', () => {
    const styles = Object.values(typography);
    expect(styles).toHaveLength(14);
    expect(new Set(styles.map((s) => s.fontFamily))).toEqual(
      new Set(['Inter_400Regular', 'Inter_500Medium', 'Inter_600SemiBold', 'Inter_700Bold']),
    );
    for (const style of styles) expect(style.fontWeight).toBeUndefined();
    expect(typography.mainTitle).toMatchObject({
      fontSize: 32,
      lineHeight: 40,
      letterSpacing: -1.2,
    });
    expect(typography.navigation).toMatchObject({
      fontFamily: 'Inter_500Medium',
      fontSize: 11,
      lineHeight: 16,
    });
    expect(typography.navigationActive).toMatchObject({
      fontFamily: 'Inter_600SemiBold',
      fontSize: 11,
      lineHeight: 16,
    });
  });
  it('keeps Tamil marks spaced and mixed content on a comfortable baseline', () => {
    const tamil = '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd';
    for (const variant of Object.keys(typography) as (keyof typeof typography)[]) {
      const native = textStyle(variant, tamil, true);
      const mixed = textStyle(variant, 'Inter ' + tamil, true);
      expect(native.fontFamily).toBeUndefined();
      expect(native.letterSpacing).toBe(0);
      expect(mixed.letterSpacing).toBe(0);
      expect(mixed.lineHeight).toBeGreaterThanOrEqual(typography[variant].lineHeight!);
      expect(mixed.fontFamily).toBe(typography[variant].fontFamily);
    }
  });
  it('falls back to system weights on a failed load', () => {
    expect(textStyle('mainTitle', 'Title', false)).toMatchObject({
      fontWeight: '600',
      fontSize: 32,
    });
    expect(textStyle('body', 'Body', false).fontFamily).toBeUndefined();
  });
});
