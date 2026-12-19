import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader, EmptyState } from '@/components/ui';

export interface ModuleFoundationViewProps {
  title: string;
  subtitle: string;
  emptyTitle: string;
  emptyDescription: string;
  icon: ReactNode;
}

export function ModuleFoundationView({
  title,
  subtitle,
  emptyTitle,
  emptyDescription,
  icon,
}: ModuleFoundationViewProps) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <ScreenContainer>
      <AppHeader
        title={title}
        subtitle={subtitle}
        onPressSettings={() => router.push('/settings')}
        settingsAccessibilityLabel={t('screens.settings.title')}
      />
      <EmptyState
        icon={icon}
        badgeText={t('common.phaseBadge')}
        title={emptyTitle}
        description={emptyDescription}
      />
    </ScreenContainer>
  );
}
