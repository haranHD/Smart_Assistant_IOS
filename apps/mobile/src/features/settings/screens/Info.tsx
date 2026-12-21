import icon from '../../../../assets/images/icon.png';
import { Image, View, Platform } from 'react-native';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { AppText } from '@/components/ui';
import { Page, Group, Row } from '../components';
export function About() {
  const { t } = useTranslation();
  const config = Constants.expoConfig;
  const build =
    Platform.OS === 'ios' && Constants.appOwnership !== 'expo'
      ? (Constants.nativeBuildVersion ?? config?.ios?.buildNumber)
      : undefined;
  return (
    <Page title="about">
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Image source={icon} style={{ width: 80, height: 80, borderRadius: 18 }} />
        <AppText variant="sectionHeading">{config?.name ?? t('app.name')}</AppText>
      </View>
      <Group>
        {config?.version ? <Row label={t('account.version')} value={config.version} /> : null}
        {Platform.OS === 'ios' && (
          <>
            <Row label="iOS" value={String(Platform.Version)} />
            {config?.sdkVersion && <Row label="Expo SDK" value={config.sdkVersion} />}
            {Constants.expoVersion && <Row label="Expo Go" value={Constants.expoVersion} />}
          </>
        )}
        {build ? <Row label={t('account.build')} value={build} /> : null}
      </Group>
    </Page>
  );
}
export function Info({ help = false }: { help?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState('');
  const topics = help
    ? ['task', 'repeat', 'complete', 'notes', 'remind', 'switch', 'permission']
    : ['storage', 'dictation', 'images', 'system', 'owner'];
  return (
    <Page title={help ? 'help' : 'privacy'}>
      {topics.map((k) => (
        <Group key={k}>
          <Row
            label={t('account.' + k + 'Q')}
            onPress={help ? () => setOpen(open === k ? '' : k) : undefined}
          >
            {help ? open === k ? <ChevronUp size={18} /> : <ChevronDown size={18} /> : null}
          </Row>
          {!help || open === k ? (
            <AppText tone="secondary" style={{ padding: 16 }}>
              {t('account.' + k + 'A')}
            </AppText>
          ) : null}
        </Group>
      ))}
    </Page>
  );
}
