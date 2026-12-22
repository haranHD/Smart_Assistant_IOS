import { expect, it, vi } from 'vitest';
import { preparedRecording } from '../src/features/voice-assistant/recording';

function nativeRecorder() {
  let released = false;
  const read = vi.fn(() => {
    if (released) throw new Error('Unable to find the native shared object');
    return 'file:///recording.m4a';
  });
  const recorder = {
    get uri() {
      return read();
    },
    stop: vi.fn(async () => {
      if (released) throw new Error('Already released');
    }),
  };
  return {
    recorder,
    read,
    release: () => {
      released = true;
    },
  };
}

it('cleans up before auto-save closes the sheet without reading a released recorder', async () => {
  const { recorder, read, release } = nativeRecorder();
  const events: string[] = [];
  const recording = preparedRecording(recorder, false, (uri) => events.push('delete ' + uri));
  const text = await recording.finish(async (uri) => {
    events.push('upload ' + uri);
    return 'Call Ravi, save';
  });
  release();
  events.push('save');
  expect(text).toBe('Call Ravi, save');
  expect(events).toEqual(['upload file:///recording.m4a', 'delete file:///recording.m4a', 'save']);
  expect(read).toHaveBeenCalledTimes(1);
});

it('preserves the upload error and removes the file if unmounted during transcription', async () => {
  const { recorder, read, release } = nativeRecorder();
  const cleanup = vi.fn();
  const recording = preparedRecording(recorder, false, cleanup);
  await expect(
    recording.finish(async () => {
      release();
      throw new Error('Upload cancelled');
    }),
  ).rejects.toThrow('Upload cancelled');
  expect(cleanup).toHaveBeenCalledWith('file:///recording.m4a');
  expect(read).toHaveBeenCalledTimes(1);
});

it('can cancel after native release without an unhandled rejection', async () => {
  const { recorder, release } = nativeRecorder();
  const cleanup = vi.fn();
  const recording = preparedRecording(recorder, false, cleanup);
  release();
  await recording.discard();
  expect(cleanup).toHaveBeenCalledOnce();
});

it('uses the new browser URL created by stop', async () => {
  const recorder = {
    uri: 'blob:old',
    async stop() {
      this.uri = 'blob:new';
    },
  };
  const cleanup = vi.fn();
  const recording = preparedRecording(recorder, true, cleanup);
  expect(await recording.finish(async (uri) => uri)).toBe('blob:new');
  expect(cleanup).toHaveBeenCalledWith('blob:new');
});
