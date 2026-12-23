import { switchTrack } from '@/theme/colors';
import { usePagePopup } from '@/components/ui/SavePopup';
import { AppState, Platform, Switch, Linking } from 'react-native';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AppText, AppButton } from '@/components/ui';
import { usePreferences, useUpdatePreferences } from '../account';
import { Page, Group, Row, Loading, Result } from '../components';
import { list } from '../../planner/hooks';
import { reconcile, setReminderPreference } from '../../planner/notifications';
export function Notifications() {
  const { t } = useTranslation();
  const a = (k: string) => t('account.' + k);
  const show = usePagePopup();
  const prefs = usePreferences(),
    save = useUpdatePreferences();
  const [message, report] = useState('');
  const [busy, setBusy] = useState(false);
  const permission = useQuery({
    queryKey: ['osPermission'],
    networkMode: 'always',
    queryFn: async () =>
      Platform.OS === 'ios'
        ? (await (await import('expo-notifications')).getPermissionsAsync()).status
        : 'unsupported',
  });
  const { refetch } = permission;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refetch();
    });
    return () => sub.remove();
  }, [refetch]);
  async function sync(enabled: boolean) {
    report('');
    setBusy(true);
    try {
      const off = await setReminderPreference(enabled);
      if (!enabled) {
        if (off === 'alertsOff') show('planner.alertsOff');
        else report(off);
        return;
      }
      if (Platform.OS !== 'ios') {
        report('unsupported');
        return;
      }
      const n = await import('expo-notifications');
      let access = await n.getPermissionsAsync();
      if (!access.granted && access.canAskAgain) access = await n.requestPermissionsAsync();
      const status = await reconcile(await list('reminders'));
      if (access.granted && (status === 'scheduled' || status === 'idle'))
        show('planner.' + status);
      else report(access.granted ? status : 'denied');
    } catch {
      report('scheduleFailed');
    } finally {
      setBusy(false);
      void refetch();
    }
  }
  return (
    <Page title="notifications">
      <Loading query={prefs} />
      {prefs.data ? (
        <Group foot={a('notificationHelp')}>
          <Row label={a('alerts')}>
            <Switch
              trackColor={switchTrack}
              accessibilityLabel={a('alerts')}
              value={prefs.data.notificationsEnabled}
              disabled={busy || save.isPending}
              onValueChange={(value) => {
                report('');
                save.mutate(
                  { notificationsEnabled: value },
                  { onSuccess: (data) => void sync(data.notificationsEnabled) },
                );
              }}
            />
          </Row>
          <Row label={a('permission')} value={permission.data ? a(permission.data) : undefined} />
          {permission.data === 'denied' ? (
            <Row
              label={a('openSettings')}
              onPress={() => void Linking.openSettings().catch(() => report('failed'))}
            />
          ) : null}
        </Group>
      ) : null}
      <Loading query={permission} />
      {prefs.data ? (
        <AppButton
          title={t('planner.sync')}
          disabled={save.isPending}
          loading={busy}
          onPress={() => void sync(prefs.data!.notificationsEnabled)}
        />
      ) : null}
      <Result mutation={save} />
      {message ? (
        <AppText accessibilityLiveRegion="polite">{t('planner.' + message)}</AppText>
      ) : null}
    </Page>
  );
}
