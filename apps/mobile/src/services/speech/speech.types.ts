import type { LanguageCode, VoiceIntentType } from '@smart-note/shared-types';

export type SpeechProviderName = 'apple-speech' | 'google-cloud-stt' | 'whisper';

export interface SpeechRecognitionResult {
  transcript: string;
  confidence?: number;
  detectedLanguage?: LanguageCode | 'tanglish';
  provider: SpeechProviderName;
}

export interface ParsedVoiceCommand {
  intent: VoiceIntentType;
  title?: string;
  frequency?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  time?: string;
  reminder?: boolean;
  requiresConfirmation: boolean;
}

/**
 * Provider-independent speech recognition interface.
 * Concrete native providers will be evaluated on a physical iPhone in Phase 2.
 */
export interface SpeechRecognitionProvider {
  readonly name: SpeechProviderName;
  isAvailable(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  startListening(languageHint?: LanguageCode): Promise<void>;
  stopListening(): Promise<SpeechRecognitionResult | null>;
}
