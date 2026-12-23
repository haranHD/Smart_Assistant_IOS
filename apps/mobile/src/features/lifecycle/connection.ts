import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { connectivity } from './policy';

const subscribe = (notify: () => void) => onlineManager.subscribe(notify);
const snapshot = () => onlineManager.isOnline();
export const useOnline = () => useSyncExternalStore(subscribe, snapshot, () => true);
let sequence = 0;
function update(state: Network.NetworkState) {
  const next = connectivity(state);
  if (next !== undefined) {
    sequence++;
    onlineManager.setOnline(next);
  }
}
export async function checkNetwork() {
  const id = ++sequence;
  try {
    const state =
      Platform.OS === 'web'
        ? { isConnected: navigator.onLine }
        : await Network.getNetworkStateAsync();
    if (id === sequence) update(state);
  } catch {
    // An unavailable reachability probe is not proof of disconnection.
  }
}
export function useNetworkMonitor() {
  useEffect(() => {
    const foreground = AppState.addEventListener('change', (s) => {
      if (s === 'active') void checkNetwork();
    });
    const sub = Platform.OS === 'web' ? undefined : Network.addNetworkStateListener(update);
    if (Platform.OS === 'web') {
      window.addEventListener('online', checkNetwork);
      window.addEventListener('offline', checkNetwork);
    }
    void checkNetwork();
    return () => {
      sequence++;
      foreground.remove();
      sub?.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('online', checkNetwork);
        window.removeEventListener('offline', checkNetwork);
      }
    };
  }, []);
}
