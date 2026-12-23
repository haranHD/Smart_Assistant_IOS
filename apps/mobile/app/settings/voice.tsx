import { Page } from '@/features/settings/components';
import { VoiceSettings } from '@/features/voice-assistant/VoiceSettings';

export default function VoiceScreen() {
  return (
    <Page title="voiceAssistant">
      <VoiceSettings />
    </Page>
  );
}
