import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';

  return {
    ...config,
    name: 'Smart Note Assistant',
    slug: 'smart-note-assistant',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'smart-note-assistant',
    userInterfaceStyle: 'light',
    ios: {
      supportsTablet: true,
      usesAppleSignIn: true,
      // Temporary bundle identifier pending client Apple Developer account approval
      bundleIdentifier: 'com.smartnoteassistant.app',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-font',
      ['expo-notifications', { sounds: ['./assets/audio/reminder_ring.wav'] }],
      // iOS plist mods run in reverse order. Audio owns the final microphone purpose string.
      [
        'expo-audio',
        {
          microphonePermission: 'Record your voice only when you choose to dictate text.',
          enableBackgroundRecording: false,
          enableBackgroundPlayback: false,
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission: 'Choose a photo for your local profile.',
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      'expo-localization',
      'expo-sqlite',
      'expo-secure-store',
      'expo-apple-authentication',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#EFF4F8',
          image: './assets/images/splash-icon.png',
          imageWidth: 76,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      appEnv,
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:4000',
    },
  };
};
