import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { textStyle } from '../src/theme/typography';

const resolve = createRequire(import.meta.url).resolve;

describe('iPhone presentation', () => {
  it('keeps the microphone and photo purpose strings after all Expo plugins run', () => {
    // Reading app.config.ts alone misses conflicts between native permission plugins.
    const output = execFileSync(
      process.execPath,
      [resolve('expo/bin/cli'), 'config', '--type', 'introspect', '--json'],
      { encoding: 'utf8', env: { ...process.env, EXPO_OFFLINE: '1' } },
    );
    const plist = JSON.parse(output)._internal.modResults.ios.infoPlist;
    expect(plist.NSMicrophoneUsageDescription).toMatch(/record.*voice/i);
    expect(plist.NSPhotoLibraryUsageDescription).toMatch(/photo/i);
    expect(plist.NSCameraUsageDescription).toBeUndefined();
    expect(plist.UIUserInterfaceStyle).toBe('Light');
  }, 30000);

  it('selects Inter for loaded English labels and system fonts for Tamil or failed loading', () => {
    expect(textStyle('navigationActive', 'To-Do', true).fontFamily).toBe('Inter_600SemiBold');
    expect(textStyle('navigationActive', 'To-Do', false).fontFamily).toBeUndefined();
    const tamil = textStyle('navigationActive', '\u0ba8\u0bbf\u0ba9\u0bc8\u0bb5\u0bc1', true);
    expect(tamil.fontFamily).toBeUndefined();
    expect(tamil.letterSpacing).toBe(0);
    const mixed = textStyle('body', 'Review \u0baa\u0ba3\u0bbf', true);
    expect(mixed.letterSpacing).toBe(0);
    expect(mixed.lineHeight).toBeGreaterThanOrEqual(23);
  });
});
