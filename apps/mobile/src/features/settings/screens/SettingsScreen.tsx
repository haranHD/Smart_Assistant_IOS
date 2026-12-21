import { VoiceSettings } from '../../voice-assistant/VoiceSettings';
import { useRouter } from 'expo-router';
import {
  Languages,
  Bell,
  SquareCheck,
  ShieldCheck,
  CircleHelp,
  Info,
  Activity,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { fetchApiHealth, fetchApiReadiness, fetchSpeechReadiness } from '@/services/api/health.api';
import { ApiClientError } from '@/services/api/client';
import { transcriptionError } from '../../voice-assistant/logic';
import { AppText } from '@/components/ui';
import { Avatar } from '../../profile/Avatar';
import { usePhoto } from '../../profile/photo';
import { useProfile, usePreferences } from '../account';
import { Page, Group, Row, Loading } from '../components';
export function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const profile = useProfile(),
    prefs = usePreferences(),
    photo = usePhoto();
  const a = (k: string) => t('account.' + k);
  return (
    <Page title="settings">
      <Loading query={profile} />
      {profile.data ? (
        <Group>
          <Row
            label={profile.data.displayName || a('setup')}
            leading={<Avatar name={profile.data.displayName} uri={photo.data} />}
            value={a('personal')}
            onPress={() => router.navigate('/settings/profile')}
          />
        </Group>
      ) : null}
      <Group label={a('preferences')}>
        <Row
          icon={Languages}
          label={a('language')}
          value={prefs.data ? a(prefs.data.language) : undefined}
          onPress={() => router.navigate('/settings/language')}
        />
        <Row
          icon={Bell}
          label={a('notifications')}
          value={
            prefs.data
              ? t(prefs.data.notificationsEnabled ? 'planner.enabled' : 'planner.disabled')
              : undefined
          }
          onPress={() => router.navigate('/settings/notifications')}
        />
        <Row
          icon={SquareCheck}
          label={a('tasks')}
          onPress={() => router.navigate('/settings/tasks')}
        />
      </Group>
      <VoiceSettings />
      <Loading query={prefs} />
      <Group label={a('security')}>
        <Row
          icon={ShieldCheck}
          label={a('privacy')}
          onPress={() => router.navigate('/settings/privacy')}
        />
      </Group>
      <Group label={a('support')}>
        <Row
          icon={CircleHelp}
          label={a('help')}
          onPress={() => router.navigate('/settings/help')}
        />
        <Row icon={Info} label={a('about')} onPress={() => router.navigate('/settings/about')} />
      </Group>
      {__DEV__ ? <Diagnostics /> : null}
    </Page>
  );
}
function Diagnostics() {
  const { t } = useTranslation();
  const result = useQuery({
    queryKey: ['api-health'],
    enabled: false,
    queryFn: async () =>
      Promise.all([
        fetchApiHealth(),
        fetchApiReadiness(),
        fetchSpeechReadiness().then(
          (ready) => (ready ? 'serviceReady' : 'unavailable'),
          (error: unknown) =>
            error instanceof ApiClientError
              ? transcriptionError(error.code, error.statusCode)
              : 'networkError',
        ),
      ]),
  });
  return (
    <Group label={t('account.diagnostics')}>
      <Row
        icon={Activity}
        label={t(
          result.isFetching ? 'screens.settings.checkingHealth' : 'screens.settings.checkHealth',
        )}
        disabled={result.isFetching}
        onPress={() => void result.refetch()}
      />
      {result.isError || result.data ? (
        <AppText style={{ padding: 16 }}>
          {result.isError
            ? t('screens.settings.apiUnreachable')
            : t('screens.settings.apiReachable') +
              ' / ' +
              t(
                result.data?.[1].checks.database.status === 'connected'
                  ? 'screens.settings.dbConnected'
                  : 'screens.settings.dbDisconnected',
              ) +
              '\n' +
              t('voice.' + result.data?.[2])}
        </AppText>
      ) : null}
    </Group>
  );
}
