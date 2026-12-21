import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// A page sheet can have a different origin and insets from its presenting screen.
export function ModalSafeArea({ children }: { children: ReactNode }) {
  return Platform.OS === 'ios' ? <SafeAreaProvider>{children}</SafeAreaProvider> : children;
}
