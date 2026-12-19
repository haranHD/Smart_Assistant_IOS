import { z } from 'zod';
import { readiness, result } from './voice.schema';
export class SpeechFailure extends Error {
  constructor(
    public status: number,
    code: string,
  ) {
    super(code);
  }
}
export type Provider = (signal: AbortSignal, body?: FormData) => Promise<unknown>;
export const localProvider: Provider = async (signal, body) => {
  const url = new URL(process.env.SPEECH_SERVICE_URL ?? 'http://127.0.0.1:8001');
  if (
    url.protocol !== 'http:' ||
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.username ||
    url.password
  )
    throw new SpeechFailure(503, 'SERVICE_UNAVAILABLE');
  const response = await fetch(new URL(body ? '/transcribe' : '/health/ready', url), {
    method: body ? 'POST' : 'GET',
    body,
    signal,
    redirect: 'error',
  });
  const json = (await response.json()) as { detail?: string };
  if (!response.ok) {
    const code = [
      'NO_SPEECH',
      'INVALID_AUDIO',
      'TOO_LONG',
      'EMPTY_AUDIO',
      'TIMEOUT',
      'BUSY',
      'MODEL_UNAVAILABLE',
      'TOO_LARGE',
    ].find((k) => k === json.detail);
    throw new SpeechFailure(response.status, code ?? 'SERVICE_UNAVAILABLE');
  }
  return json;
};
export async function recognize(provider: Provider, signal: AbortSignal, body?: FormData) {
  const timeout = AbortSignal.timeout(
    z.coerce
      .number()
      .int()
      .positive()
      .max(180000)
      .parse(process.env.SPEECH_TIMEOUT_MS ?? 95000),
  );
  try {
    const value = await provider(AbortSignal.any([timeout, signal]), body);
    return body ? result.parse(value) : readiness.parse(value);
  } catch (error) {
    if (error instanceof SpeechFailure) throw error;
    throw new SpeechFailure(
      timeout.aborted ? 504 : 503,
      timeout.aborted ? 'TIMEOUT' : 'SERVICE_UNAVAILABLE',
    );
  }
}
