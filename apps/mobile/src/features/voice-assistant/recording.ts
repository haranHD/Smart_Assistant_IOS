type Recorder = { readonly uri: string | null; stop(): Promise<void> };

// Expo releases the native recorder when its sheet unmounts. Capture the path
// after prepare, while the native object exists. Web creates its URL on stop.
export function preparedRecording(
  recorder: Recorder,
  web: boolean,
  cleanup: (uri: string) => void,
) {
  let uri = web ? null : recorder.uri;
  async function finish<T>(consume: (path: string) => Promise<T>) {
    try {
      await recorder.stop();
      if (web) uri = recorder.uri;
      if (!uri) throw new Error('Missing recording file');
      return await consume(uri);
    } finally {
      if (uri) {
        try {
          cleanup(uri);
        } catch {
          // A temporary file may already have been removed by the OS.
          console.warn('Could not remove the temporary voice recording.');
        }
      }
    }
  }
  async function discard() {
    try {
      await finish(async () => undefined);
    } catch {
      // Cancellation may follow native release or an interrupted recording.
    }
  }
  return { finish, discard };
}
