export function connectivity(state: { isConnected?: boolean; isInternetReachable?: boolean }) {
  if (state.isConnected === false || state.isInternetReachable === false) return false;
  return state.isConnected || state.isInternetReachable || undefined;
}
export function failureKind(error: unknown) {
  const e = error as { statusCode?: number; code?: string } | undefined;
  if (
    e?.code === 'ECONNABORTED' ||
    e?.code === 'ETIMEDOUT' ||
    e?.statusCode === 408 ||
    e?.statusCode === 504
  )
    return 'timeout';
  if (e?.statusCode === 503) return 'interruption';
  if (e?.code === 'ERR_NETWORK' || (e?.statusCode ?? 0) >= 500) return 'unavailable';
  return 'loadFailed';
}
export function retryRead(count: number, error: unknown) {
  return count < 1 && failureKind(error) !== 'loadFailed';
}
