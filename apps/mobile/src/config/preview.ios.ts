import Constants, { ExecutionEnvironment } from 'expo-constants';
export const expoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const preview =
  __DEV__ &&
  expoGo &&
  (process.env.EXPO_PUBLIC_APP_ENV ?? 'development') === 'development' &&
  process.env.EXPO_PUBLIC_EXPO_GO_LOGIN !== '1';
