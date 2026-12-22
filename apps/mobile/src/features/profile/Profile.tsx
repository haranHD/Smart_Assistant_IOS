import { usePagePopup } from '@/components/ui/SavePopup';
import { useState, useRef } from 'react';
import { View, Alert, Platform, Linking } from 'react-native';
import { useRouter, usePreventRemove } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import type { PersonalProfile } from '@smart-note/contracts';
import { profileFormSchema } from '@smart-note/validation';
import { AppButton, AppText, AppTextInput } from '@/components/ui';
import { Avatar } from './Avatar';
import { usePhoto, pickPhoto, storePhoto } from './photo';
import { Page, Group, Row, Loading } from '../settings/components';
import { useProfile, useUpdateProfile } from '../settings/account';
export function Profile({ edit = false }: { edit?: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  const query = useProfile(),
    photo = usePhoto();
  const data = query.data;
  const a = (key: string) => t('account.' + key);
  return (
    <Page title={edit ? 'edit' : 'profile'}>
      <Loading query={query} />
      <Loading query={photo} />
      {data && photo.isSuccess ? (
        edit ? (
          <Editor data={data} photo={photo.data} />
        ) : (
          <>
            <View style={{ alignItems: 'center', gap: 10 }}>
              <Avatar name={data.displayName} uri={photo.data} size={88} />
              <AppText variant="sectionHeading">{data.displayName || a('setup')}</AppText>
            </View>
            <Group label={a('personal')}>
              <Row label={a('name')} value={data.displayName || a('missing')} />
              <Row label={a('email')} value={data.email || a('missing')} />
              <Row
                label={a('language')}
                value={a(data.language)}
                onPress={() => router.navigate('/settings/language')}
              />
            </Group>
            <AppButton title={a('edit')} onPress={() => router.navigate('/settings/edit')} />
          </>
        )
      ) : null}
    </Page>
  );
}
function Editor({ data, photo }: { data: PersonalProfile; photo: string | null }) {
  const { t } = useTranslation();
  const a = (k: string) => t('account.' + k);
  const client = useQueryClient();
  const save = useUpdateProfile();
  const [uri, setUri] = useState(photo);
  const [busy, setBusy] = useState(false);
  const show = usePagePopup();
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const {
    watch,
    reset,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { isDirty },
  } = useForm({
    defaultValues: {
      displayName: data.displayName ?? '',
      email: data.email ?? '',
      language: data.language,
    },
  });
  const values = watch();
  usePreventRemove(isDirty || photo !== uri || busy, ({ repeat }) => {
    if (busy) return;
    if (Platform.OS === 'web') {
      if (window.confirm(t('planner.discard'))) repeat();
      return;
    }
    Alert.alert(t('planner.discard'), undefined, [
      { text: t('planner.cancel'), style: 'cancel' },
      { text: t('planner.confirm'), style: 'destructive', onPress: repeat },
    ]);
  });
  async function choose() {
    setBusy(true);
    setMessage('');
    try {
      const next = await pickPhoto();
      if (next) setUri(next);
    } catch (e) {
      setMessage(
        e instanceof Error && ['galleryDenied', 'invalidPhoto'].includes(e.message)
          ? e.message
          : 'photoError',
      );
    } finally {
      setBusy(false);
    }
  }
  const submit = handleSubmit(async (raw) => {
    if (lock.current) return;
    setMessage('');
    const valid = profileFormSchema.safeParse({ ...raw, email: raw.email.trim() || null });
    if (!valid.success) {
      for (const issue of valid.error.issues)
        setError(issue.path[0] as keyof typeof values, { type: 'validate' });
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const saved = await save.mutateAsync(valid.data);
      reset({
        displayName: saved.displayName ?? '',
        email: saved.email ?? '',
        language: saved.language,
      });
      if (uri !== photo) {
        try {
          const next = await storePhoto(uri);
          client.setQueryData(['planner-avatar'], next);
          setUri(next);
        } catch {
          setMessage('partial');
          return;
        }
      }
      show('account.saved');
    } catch {
      setMessage('failed');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  });
  return (
    <>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Avatar size={88} name={values.displayName} uri={uri} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          <AppButton
            variant="ghost"
            title={a(uri ? 'replace' : 'choose')}
            disabled={busy}
            onPress={() => void choose()}
          />
          {uri ? (
            <AppButton
              variant="ghost"
              title={a('remove')}
              disabled={busy}
              onPress={() => {
                setUri(null);
                setMessage('');
              }}
            />
          ) : null}
        </View>
        <AppText tone="accent" variant="caption">
          {a('local')}
        </AppText>
        {message === 'galleryDenied' ? (
          <AppButton
            variant="secondary"
            title={a('openSettings')}
            onPress={() => void Linking.openSettings().catch(() => setMessage('photoError'))}
          />
        ) : null}
      </View>
      {(['displayName', 'email'] as const).map((name) => (
        <Controller
          key={name}
          name={name}
          control={control}
          render={({ field, fieldState }) => (
            <AppTextInput
              label={a(name === 'email' ? 'optionalEmail' : 'name')}
              editable={!busy}
              autoCapitalize={name === 'email' ? 'none' : 'words'}
              keyboardType={name === 'email' ? 'email-address' : 'default'}
              autoCorrect={false}
              value={field.value}
              onChangeText={(v) => {
                field.onChange(v);
                setMessage('');
              }}
              errorMessage={
                fieldState.error ? a(name === 'email' ? 'badEmail' : 'badName') : undefined
              }
            />
          )}
        />
      ))}
      <Group label={a('language')}>
        {(['en', 'ta'] as const).map((code) => (
          <Row
            key={code}
            label={a(code)}
            selected={values.language === code}
            disabled={busy}
            onPress={() => {
              setMessage('');
              setValue('language', code, { shouldDirty: true });
            }}
          />
        ))}
      </Group>
      {message ? (
        <AppText tone="error" accessibilityLiveRegion="polite">
          {a(message)}
        </AppText>
      ) : null}
      <AppButton title={a('save')} loading={busy} onPress={() => void submit()} />
    </>
  );
}
