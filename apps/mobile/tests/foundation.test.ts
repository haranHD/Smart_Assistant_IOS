import { describe, expect, it } from 'vitest';
import { getMobileConfig, normalizeApiBaseUrl } from '../src/config/env';
import {
  initializeI18n,
  resolveInitialLanguage,
  resources,
  setAppLanguage,
} from '../src/localization';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  navigationColors,
  lightColors,
  priorityTone,
  ScreenColors,
  taskColors,
  useAppTheme,
} from '../src/theme';

describe('Mobile Phase 1 foundation', () => {
  it('normalizes EXPO_PUBLIC_API_BASE_URL and flags localhost URLs', () => {
    expect(normalizeApiBaseUrl('http://192.168.1.50:4000///')).toBe('http://192.168.1.50:4000');
    expect(normalizeApiBaseUrl(undefined)).toBe('http://localhost:4000');

    const prev = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://192.168.1.42:4000';
    const config = getMobileConfig();
    expect(config.apiBaseUrl).toBe('http://192.168.1.42:4000');
    expect(config.isLocalhostApiUrl).toBe(false);
    process.env.EXPO_PUBLIC_API_BASE_URL = prev;
  });

  it('initializes bilingual English and Tamil localization with Unicode preservation', async () => {
    expect(resolveInitialLanguage('ta-IN')).toBe('ta');
    expect(resolveInitialLanguage('en-US')).toBe('en');

    const instance = await initializeI18n('en');
    expect(instance.t('tabs.todo')).toBe('To-Do');
    expect(instance.t('screens.repetitive.title')).toBe('Repetitive Task');

    await setAppLanguage('ta');
    expect(instance.t('tabs.todo')).toBe(resources.ta.translation.tabs.todo);
    expect(instance.t('screens.details.title')).toBe('விரிவான குறிப்புகள்');

    await setAppLanguage('en');
  });

  it('always uses the light palette', () => {
    function Palette() {
      const { colors } = useAppTheme();
      return [colors.primary, colors.background, colors.surface].join(',');
    }
    const probe = createElement(Palette);
    expect(renderToStaticMarkup(probe)).toBe('#0068D7,#F6F9FD,#FFFFFF');
    expect(
      renderToStaticMarkup(createElement(ScreenColors.Provider, { value: taskColors }, probe)),
    ).toBe('#0068D7,#F6F9FD,#FFFFFF');
  });
});

it('keeps primary actions, feedback text and priorities readable on their surfaces', () => {
  const c = lightColors;
  expect(taskColors).toBe(c);
  expect(c.primaryPressed).toBe('#0055BB');
  expect(c.textPrimary).toBe('#152131');
  expect(c.textSecondary).toBe('#64748B');
  expect(c.surfaceSecondary).toBe('#E8F2FD');
  expect(c.border).toBe('#D6E6F7');
  expect(c.track).toBe('#CADFF5');
  expect(c.accent).toBe('#2689E8');
  expect(priorityTone('normal')).toEqual({ background: '#DCE8F2', active: '#466A84' });
  expect(priorityTone('low')).toEqual({ background: '#E5EDE5', active: '#526B58' });
  expect(priorityTone('high')).toEqual({ background: '#F6F9FC', active: '#913F40' });
  expect(c.voiceAction).toBe(c.primary);
  expect(navigationColors.todo.background).toBe('#E8F2FD');
  expect(navigationColors.inactive).toBe(c.textPrimary);
  function luminance(hex: string) {
    return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const n = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
      return sum + weight * (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    }, 0);
  }
  function contrast(ink: string, surface: string) {
    return (luminance(surface) + 0.05) / (luminance(ink) + 0.05);
  }
  expect(
    contrast(navigationColors.inactive, navigationColors.todo.background),
  ).toBeGreaterThanOrEqual(4.5);
  for (const role of ['success', 'warning', 'error'] as const)
    expect(contrast(c[`${role}Text`], c[`${role}Background`])).toBeGreaterThanOrEqual(4.5);
  for (const priority of ['high', 'normal', 'low']) {
    const tone = priorityTone(priority);
    expect(contrast(tone.active, tone.background)).toBeGreaterThanOrEqual(4.5);
  }
  for (const fill of [c.primary, c.primaryPressed, c.muted, c.textSecondary, c.errorText])
    expect(contrast(fill, c.white)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.muted, c.surfaceSecondary)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.primaryPressed, c.surfaceSecondary)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.primary, c.settingsTint)).toBeGreaterThanOrEqual(3);
  for (const ink of [
    navigationColors.inactive,
    ...[
      navigationColors.todo,
      navigationColors.repetitive,
      navigationColors.details,
      navigationColors.reminder,
    ].map((tab) => tab.active),
  ]) {
    expect(contrast(ink, navigationColors.surface)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(c.muted, c.background)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(navigationColors.repetitive.active, c.white)).toBeGreaterThanOrEqual(3);
  expect(contrast(c.controlOutline, c.white)).toBeGreaterThanOrEqual(3);
});
