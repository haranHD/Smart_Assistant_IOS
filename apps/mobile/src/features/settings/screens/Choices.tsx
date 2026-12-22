import { usePagePopup } from '@/components/ui/SavePopup';
import { useTranslation } from 'react-i18next';
import { usePreferences, useUpdatePreferences } from '../account';
import { Page, Group, Row, Loading, Result } from '../components';
import type { PlannerPreferences } from '@smart-note/contracts';
export function Choices({ language = false }: { language?: boolean }) {
  const { t } = useTranslation();
  const show = usePagePopup();
  const prefs = usePreferences(),
    save = useUpdatePreferences();
  function group<K extends keyof PlannerPreferences>(key: K, options: PlannerPreferences[K][]) {
    return (
      <Group
        label={t('account.' + key)}
        foot={
          key === 'language'
            ? t('screens.settings.languageDescription')
            : key === 'defaultFilter'
              ? t('account.filterHelp')
              : undefined
        }
      >
        {options.map((v) => (
          <Row
            key={String(v)}
            label={t((key === 'language' || key === 'taskSort' ? 'account.' : 'planner.') + v)}
            selected={prefs.data?.[key] === v}
            disabled={save.isPending}
            onPress={() => save.mutate({ [key]: v }, { onSuccess: () => show() })}
          />
        ))}
      </Group>
    );
  }
  return (
    <Page title={language ? 'language' : 'tasks'}>
      <Loading query={prefs} />
      {prefs.data ? (
        language ? (
          group('language', ['en', 'ta'])
        ) : (
          <>
            {group('defaultPriority', ['low', 'normal', 'high'])}
            {group('defaultFilter', ['all', 'pending', 'completed'])}
            {group('taskSort', ['newest', 'priority', 'title'])}
          </>
        )
      ) : null}
      <Result mutation={save} />
    </Page>
  );
}
