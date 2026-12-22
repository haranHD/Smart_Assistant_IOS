import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { playClip } from './tamilReview';
import { forTamilVoice } from './tanglish';
import { AESEncryptionKey, AESSealedData, aesEncryptAsync, aesDecryptAsync } from 'expo-crypto';
import { ApiClientError } from '@/services/api/client';
import type { SpeechLanguage, SpeechTranscript } from '@smart-note/contracts';
import { getMobileConfig } from '@/config/env';

let pairing: AESEncryptionKey | undefined;
export const paired = () => !!pairing;
export function unpair() {
  pairing = undefined;
}
export async function pair(code: string) {
  const hex = code.toLowerCase().replace(/\s/g, '');
  if (!/^[a-f0-9]{32}$/.test(hex)) throw Error('Invalid code');
  pairing = await AESEncryptionKey.import(hex, 'hex');
}
const bytes = (text: string) => new TextEncoder().encode(text);
function failure(code: string, status?: number) {
  return new ApiClientError({ message: 'Preview speech failed', code, statusCode: status });
}
export async function previewSpeech(
  uri: string,
  language: SpeechLanguage,
  signal: AbortSignal,
): Promise<SpeechTranscript> {
  return exchange(uri, language, signal);
}
export async function neuralReplay(
  text: string,
  voice: 'valluvar' | 'hema' | 'ljspeech',
  rate: number,
  signal: AbortSignal,
) {
  if (!paired() || signal.aborted || text.length > 300) return false;
  const file = new File(Paths.cache, 'replay-' + randomUUID() + '.wav');
  try {
    const { wav } = await exchange<{ wav: string }>(
      voice === 'ljspeech' ? text : forTamilVoice(text),
      voice,
      signal,
    );
    if (signal.aborted || !wav?.startsWith('UklG') || wav.length > 4000000) return false;
    file.write(wav, { encoding: 'base64' });
    return await playClip(file.uri, rate, signal, 100000);
  } catch {
    return false;
  } finally {
    if (file.exists) file.delete();
  }
}
async function exchange<T>(
  uri: string,
  language: SpeechLanguage | 'valluvar' | 'hema' | 'ljspeech',
  signal: AbortSignal,
): Promise<T> {
  const key = pairing;
  if (!key) throw failure('PAIR');
  const host =
    process.env.EXPO_PUBLIC_VOICE_PREVIEW_HOST ?? new URL(getMobileConfig().apiBaseUrl).hostname;
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) throw failure('NETWORK');
  const base = 'http://' + host + ':58479';
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) throw failure('NETWORK');
  signal.addEventListener('abort', cancel);
  const replay = language === 'valluvar' || language === 'hema' || language === 'ljspeech';
  const timer = setTimeout(cancel, replay ? 25000 : 105000);
  try {
    const first = await fetch(base + '/challenge', { signal: controller.signal });
    if (!first.ok) throw failure('NETWORK', first.status);
    const { id } = await first.json();
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) throw failure('NETWORK');
    const audio = replay ? bytes(uri) : await new File(uri).bytes();
    if (audio.length > 10485760) throw failure('TOO_LARGE', 413);
    const sealed = await aesEncryptAsync(audio, key, {
      additionalData: bytes('audio:' + id + ':' + language),
    });
    const response = await fetch(base + '/speech?id=' + id + '&language=' + language, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: await sealed.combined('base64'),
      signal: controller.signal,
    });
    if (response.status === 401) {
      unpair();
      throw failure('PAIR');
    }
    if (!response.ok) throw failure('NETWORK', response.status);
    const result = await response.json();
    const clear = await aesDecryptAsync(AESSealedData.fromCombined(result.sealed), key, {
      additionalData: bytes('result:' + id + ':' + (await sealed.iv('base64'))),
    });
    const reply = JSON.parse(new TextDecoder().decode(clear));
    if (!reply.data) throw failure(reply.code, reply.status);
    return reply.data;
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    throw failure(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}
