import { slateLight } from '@/theme/colors';
import { ApiClientError } from '@/services/api/client';
import { VoiceSheet } from '../voice-assistant/VoiceSheet';
import { VoiceActionButton, voiceActionClearance } from '@/components/ui/VoiceActionButton';
import { insert } from '../voice-assistant/logic';
import { ScreenColors, lightColors, navigationColors, priorityTone, spacing } from '@/theme';
import { PlannerFilters, TodoControls, TodoHeader, TodoItem } from '../tasks/TodoList';
import { usePreferences } from '../settings/account';
import { useQueryClient } from '@tanstack/react-query';
import { Repeat } from 'lucide-react-native';
import { useState, useRef, useEffect, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  AppState,
  Modal,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Platform,
  Switch,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader, AppCard, AppButton, AppText, AppTextInput } from '@/components/ui';
import { setReminderPreference, reconcile } from './notifications';
import { list, useList, useSave, useTask } from './hooks';
import {
  failureMessage,
  linkOptions,
  paths,
  payload,
  initial,
  state,
  type Draft,
  type Kind,
  type Item,
} from './model';
const line = { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' } as const;
export function Planner({ kind }: { kind: Kind }) {
  const { t, i18n } = useTranslation();
  const colors = kind === 'todo' ? slateLight : lightColors;
  const locale = (i18n.resolvedLanguage ?? i18n.language) === 'ta' ? 'ta-IN' : 'en-IN';
  const tr = (key: string) => t('planner.' + key);
  const isTask = kind === 'todo' || kind === 'repetitive';
  const sage = navigationColors.repetitive;
  const router = useRouter();
  const path = paths[kind];
  const client = useQueryClient();
  const save = useSave();
  const [voice, setVoice] = useState(false);
  const [editing, setEditing] = useState<Item | null>();
  const linking = kind === 'reminder' && editing !== undefined;
  const normal = useList('tasks', linking);
  const recurring = useList('repetitive-tasks', linking);
  const [notice, setNotice] = useState('');
  const { data: prefs } = usePreferences();
  const alerts = prefs?.notificationsEnabled;
  const lock = useRef(false);
  const onceDate = useRef('');
  useEffect(() => {
    if (kind !== 'todo' || alerts === undefined) return;
    void setReminderPreference(alerts).then((v) => {
      if (v) setNotice(v);
    });
    const refresh = () => {
      if (!alerts || Platform.OS !== 'ios') return;
      void list('reminders')
        .then((rows) => reconcile(rows))
        .then(setNotice)
        .catch(() => setNotice('scheduleFailed'));
    };
    refresh();
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        refresh();
      }
    });
    return () => listener.remove();
  }, [kind, alerts]);
  const [filter, setFilter] = useState('all');
  useEffect(() => {
    if (kind === 'todo') setFilter(prefs?.defaultFilter ?? 'all');
  }, [kind, prefs?.defaultFilter]);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const page = useList(kind === 'todo' ? 'todo' : path, true, {
    search: term,
    filter,
    sort: kind === 'todo' ? prefs?.taskSort : undefined,
  });
  const { query } = page;
  const { refetch } = query;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const rows = query.data?.items ?? [];
  const showFilters = kind !== 'repetitive' || query.data?.hasScheduled;
  useEffect(() => {
    if (kind === 'repetitive' && query.data?.hasScheduled === false) setFilter('all');
  }, [kind, query.data?.hasScheduled]);
  function pager(current: ReturnType<typeof useList>) {
    if (!current.index && !current.query.data?.hasMore) return null;
    const go = (index: number) => {
      current.setPage(index);
      if (current === page) scroll.current?.scrollTo({ y: 0, animated: false });
    };
    return (
      <View style={line}>
        <AppButton
          variant="secondary"
          title={tr('previousPage')}
          disabled={!current.index || save.isPending || current.query.isFetching}
          onPress={() => go(current.index - 1)}
        />
        <AppText>{current.index + 1}</AppText>
        <AppButton
          variant="secondary"
          title={tr('nextPage')}
          disabled={!current.query.data?.hasMore || save.isPending || current.query.isFetching}
          onPress={() => go(current.index + 1)}
        />
      </View>
    );
  }
  useEffect(() => {
    if (kind !== 'todo') return;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
    }
    function refresh() {
      clearTimeout(timer);
      void refetch();
      schedule();
    }
    schedule();
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, [kind, refetch]);

  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');

  const { control, reset, watch, setValue, getValues, subscribe } = useForm<Draft>({
    defaultValues: initial(),
  });
  const dirty = useRef(false);
  useEffect(
    () =>
      subscribe({
        formState: { isDirty: true },
        callback: ({ isDirty }) => {
          if (isDirty !== undefined) dirty.current = isDirty;
        },
      }),
    [subscribe],
  );
  const [repeat, link, priority] = watch(['repeat', 'link', 'priority']);
  const [linkPath, linkId] = link.split('/');
  const linkedPage = linkPath === 'tasks' ? normal : recurring;
  const offPage =
    linking &&
    linkId &&
    linkedPage.query.data &&
    !linkedPage.query.data.items.some((row) => row.id === linkId);
  const linked = useTask(
    linkPath === 'tasks' ? 'tasks' : 'repetitive-tasks',
    offPage ? linkId : undefined,
  );
  function open(row: Item | null) {
    if (lock.current) return;
    if (row?.source === 'occurrence') {
      router.push({ pathname: '/repetitive', params: { parent: row.recurringTaskId } });
      return;
    }
    onceDate.current = '';
    reset(row ? initial(row) : { ...initial(), priority: prefs?.defaultPriority ?? 'normal' });
    setMessage('');
    setEditing(row);
  }
  const { parent } = useLocalSearchParams<{ parent?: string }>();
  const parentResult = useTask('repetitive-tasks', kind === 'repetitive' ? parent : undefined);
  useEffect(() => {
    if (!parent || kind !== 'repetitive' || parentResult.isFetching) return;
    if (parentResult.data) {
      reset(initial(parentResult.data));
      setEditing(parentResult.data);
      setMessage('');
    } else if (parentResult.isError) setMessage('missingItem');
    router.setParams({ parent: undefined });
  }, [
    kind,
    parent,
    parentResult.data,
    parentResult.isFetching,
    parentResult.isError,
    reset,
    router,
  ]);
  function close() {
    setConfirm('');
    setEditing(undefined);
    setMessage('');
  }
  function cancel() {
    if (!lock.current && !save.isPending) {
      if (dirty.current) setConfirm('discard');
      else close();
    }
  }
  async function commit(method: 'post' | 'patch' | 'delete', url: string, data?: unknown) {
    if (lock.current) return;
    lock.current = true;
    setConfirm('');
    try {
      await save.mutateAsync({ method, path: url, data });
      if (isTask && method === 'post') {
        setFilter('all');
        setSearch('');
        setTerm('');
        page.setPage(0);
      }
      close();
      setMessage(method === 'delete' ? 'deleted' : 'saved');
      lock.current = false;
      if (kind !== 'details' && alerts)
        setNotice(
          await (Platform.OS === 'ios' ? list('reminders', client) : Promise.resolve([]))
            .then((rows) => reconcile(rows, kind === 'reminder' && method !== 'delete'))
            .catch(() => 'scheduleFailed'),
        );
    } catch (error) {
      const status = error instanceof ApiClientError ? error.statusCode : undefined;
      if (status === 404 || status === 409) void refetch();
      setMessage(failureMessage(status));
      lock.current = false;
    }
  }
  function submit() {
    const draft = getValues();
    if (kind === 'reminder' && draft.description.length > 10000) {
      setMessage('descriptionLimit');
      return;
    }
    try {
      void commit(
        editing ? 'patch' : 'post',
        editing ? path + '/' + editing.id : path,
        payload(kind, draft, !!editing),
      );
    } catch {
      setMessage(kind === 'reminder' ? 'invalid' : 'checkFields');
    }
  }
  function field(name: keyof Draft, multiline = false) {
    const label = name === 'when' && repeat === 'DAILY' ? tr('dailyTime') : tr(name);
    return (
      <Controller
        key={name}
        control={control}
        name={name}
        render={({ field: f }) => (
          <AppTextInput
            accessibilityLabel={label}
            label={label}
            errorMessage={
              kind === 'reminder' && name === 'description' && String(f.value).length > 10000
                ? tr('descriptionLimit')
                : undefined
            }
            value={String(f.value)}
            editable={!save.isPending}
            onChangeText={(value) => {
              if (!lock.current) f.onChange(value);
            }}
            multiline={multiline}
            style={
              multiline
                ? { minHeight: kind === 'details' ? 260 : 120, textAlignVertical: 'top' }
                : undefined
            }
          />
        )}
      />
    );
  }
  function choices(options: string[], value: string, select: (v: string) => void) {
    return (
      <View style={line}>
        {options.map((k) => (
          <AppButton
            key={k}
            title={tr(k)}
            accessibilityState={{ selected: value === k }}
            variant={value === k ? 'primary' : 'secondary'}
            disabled={save.isPending}
            onPress={() => {
              if (!lock.current) select(k);
            }}
          />
        ))}
      </View>
    );
  }
  const assistant = voice ? (
    <VoiceSheet
      close={() => setVoice(false)}
      apply={(field, text) => {
        if (lock.current) return;
        if (editing === undefined) {
          open(null);
          setValue(field, text.trim(), { shouldDirty: true });
        } else setValue(field, insert(getValues(field), text), { shouldDirty: true });
      }}
    />
  ) : null;
  const feedback =
    message && message !== 'descriptionLimit' ? (
      <AppText
        accessibilityLiveRegion="polite"
        tone={['saved', 'deleted'].includes(message) ? 'success' : 'error'}
      >
        {tr(message)}
      </AppText>
    ) : null;
  return (
    <ScreenColors.Provider value={colors}>
      <ScreenContainer scrollable={false}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1, minHeight: 0 }}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
            />
          }
          contentContainerStyle={{ gap: spacing.md, paddingBottom: voiceActionClearance }}
        >
          {kind === 'todo' ? (
            <>
              <TodoHeader
                completed={query.data?.completed}
                total={query.data?.total}
                settings={() => router.navigate('/settings')}
              />
              <TodoControls
                search={search}
                onSearch={setSearch}
                filter={filter}
                onFilter={setFilter}
                add={() => open(null)}
              />
            </>
          ) : (
            <>
              <AppHeader
                title={t('screens.' + kind + '.title')}
                subtitle={t('screens.' + kind + '.subtitle')}
                onPressSettings={() => router.navigate('/settings')}
                settingsAccessibilityLabel={t('screens.settings.title')}
              />
              <View style={line}>
                <View style={{ flex: 1 }}>
                  <AppTextInput
                    accessibilityLabel={tr('search')}
                    placeholder={tr('search')}
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>
                <AppButton title={tr('add')} onPress={() => open(null)} />
              </View>
              {showFilters && (
                <PlannerFilters
                  options={
                    kind === 'reminder'
                      ? ['all', 'enabled', 'disabled']
                      : kind === 'details'
                        ? ['all', 'pinned', 'unpinned']
                        : ['all', 'active', 'paused']
                  }
                  filter={filter}
                  onFilter={setFilter}
                />
              )}
            </>
          )}
          {feedback}
          {notice && (kind === 'reminder' || notice === 'scheduleFailed' || notice === 'denied') ? (
            <AppText
              tone={
                notice === 'scheduleFailed'
                  ? 'error'
                  : notice === 'denied' || notice === 'unsupported'
                    ? 'warning'
                    : notice === 'scheduled'
                      ? 'success'
                      : 'secondary'
              }
            >
              {tr(notice)}
            </AppText>
          ) : null}
          {kind === 'reminder' && alerts && query.data ? (
            <AppButton
              variant="ghost"
              title={tr('sync')}
              onPress={() =>
                void list('reminders')
                  .then((rows) => reconcile(rows, true))
                  .then(setNotice)
                  .catch(() => setNotice('scheduleFailed'))
              }
            />
          ) : null}
          {query.isPending ? (
            <ActivityIndicator />
          ) : query.isError ? (
            <AppButton title={tr('retry')} onPress={() => void query.refetch()} />
          ) : !rows?.length ? (
            <AppCard>
              <AppText>
                {search || filter !== 'all' ? tr('none') : t('screens.' + kind + '.emptyTitle')}
              </AppText>
            </AppCard>
          ) : (
            rows.map((row) => {
              const action = state(kind, row);
              if (kind === 'todo')
                return (
                  <TodoItem
                    key={row.source + '-' + (row.sourceId ?? row.id)}
                    item={row}
                    done={action.active}
                    busy={save.isPending}
                    edit={() => open(row)}
                    toggle={() => void commit('patch', action.path, action.body)}
                  />
                );
              return (
                <AppCard key={row.id}>
                  <View style={line}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={tr('edit') + ' ' + row.title}
                      style={{ flex: 1, gap: 4 }}
                      onPress={() => open(row)}
                    >
                      {kind === 'repetitive' ? (
                        <Repeat color={sage.active} size={16} accessibilityLabel={tr('repeats')} />
                      ) : null}
                      <AppText variant={kind === 'details' ? 'cardHeading' : 'taskTitle'}>
                        {row.title}
                      </AppText>
                      {row.content || row.description ? (
                        <AppText variant="description" numberOfLines={2} tone="secondary">
                          {row.content ?? row.description}
                        </AppText>
                      ) : null}
                      {row.remindAt ? (
                        <AppText variant="metadata">
                          {row.isRecurring
                            ? tr('DAILY') +
                              ' ' +
                              new Date(row.remindAt).toLocaleTimeString(locale, {
                                timeZone: row.timezone,
                              })
                            : new Date(row.remindAt).toLocaleString(locale)}
                        </AppText>
                      ) : null}
                      {row.continuous ? (
                        <AppText
                          variant="metadata"
                          style={{ color: priorityTone(row.priority).active }}
                        >
                          {tr(row.priority ?? 'normal')}
                        </AppText>
                      ) : (
                        <AppText
                          variant="metadata"
                          style={{ color: priorityTone(row.priority).active }}
                        >
                          {row.frequency ? tr(row.frequency) + ' / ' : ''}
                          {row.priority ? tr(row.priority) + ' / ' : ''}
                          {tr(action.label)}
                        </AppText>
                      )}
                    </Pressable>
                    {!row.continuous && (
                      <Switch
                        accessibilityLabel={row.title + ' ' + tr(action.label)}
                        value={action.active}
                        disabled={save.isPending}
                        onValueChange={() => void commit('patch', action.path, action.body)}
                      />
                    )}
                  </View>
                </AppCard>
              );
            })
          )}
          {pager(page)}
        </ScrollView>
        {/* The navigator already excludes the tab bar and bottom inset from this scene. */}
        <VoiceActionButton
          accessibilityLabel={t('voice.buttonLabel')}
          onPress={() => setVoice(true)}
        />
        {editing === undefined && assistant}
        <Modal
          visible={editing !== undefined}
          animationType="slide"
          presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
          onRequestClose={cancel}
        >
          <ScreenContainer>
            <View style={{ gap: 16 }}>
              <View style={{ ...line, justifyContent: 'space-between' }}>
                <AppText variant="sectionHeading">{tr(editing ? 'edit' : 'add')}</AppText>
                <AppButton
                  variant="ghost"
                  title={tr('cancel')}
                  disabled={save.isPending}
                  onPress={cancel}
                />
              </View>
              {confirm !== 'discard' ? (
                <>
                  <AppButton
                    variant="secondary"
                    title={t('voice.buttonLabel')}
                    disabled={save.isPending}
                    onPress={() => {
                      if (!lock.current) setVoice(true);
                    }}
                  />
                  {field('title')}
                  {field('description', true)}
                  {kind === 'reminder' ? (
                    <>
                      {choices(['once', 'DAILY'], repeat, (v) => {
                        if (v === repeat) return;
                        if (repeat === 'once')
                          onceDate.current = getValues('when').split(' ')[0] ?? '';
                        const clock = getValues('when').split(' ').pop() ?? '';
                        setValue(
                          'when',
                          v === 'DAILY'
                            ? clock
                            : (onceDate.current || new Date().toLocaleDateString('sv-SE')) +
                                ' ' +
                                clock,
                          { shouldDirty: true },
                        );
                        setValue('repeat', v, { shouldDirty: true });
                      })}
                      {field('when')}
                      <AppText>{tr('link')}</AppText>
                      {offPage && linked.data && (
                        <AppText>
                          ✓ {linkPath === 'tasks' ? '' : tr('repeats') + ' '}
                          {linked.data.title}
                        </AppText>
                      )}
                      <AppButton
                        title={tr('standalone')}
                        accessibilityState={{ selected: !link }}
                        variant={!link ? 'primary' : 'secondary'}
                        disabled={save.isPending}
                        onPress={() => !lock.current && setValue('link', '', { shouldDirty: true })}
                      />
                      {[normal, recurring].map((result, i) =>
                        result.query.isError ? (
                          <AppText key={i}>{tr('failed')}</AppText>
                        ) : (
                          <View key={i} style={{ gap: 8 }}>
                            {linkOptions(
                              result.query.data?.items ?? [],
                              result.offset,
                              result.query.data?.hasMore,
                            ).map((row) => {
                              const value = (i ? 'repetitive-tasks/' : 'tasks/') + row.id;
                              return (
                                <AppButton
                                  key={value}
                                  title={(i ? tr('repeats') + ' ' : '') + row.label}
                                  accessibilityState={{ selected: link === value }}
                                  variant={link === value ? 'primary' : 'secondary'}
                                  disabled={save.isPending}
                                  onPress={() =>
                                    !lock.current && setValue('link', value, { shouldDirty: true })
                                  }
                                />
                              );
                            })}
                            {pager(result)}
                          </View>
                        ),
                      )}
                    </>
                  ) : null}
                  {kind !== 'details' && kind !== 'reminder' ? (
                    <>
                      <AppText>{tr('priority')}</AppText>
                      {choices(['low', 'normal', 'high'], priority, (v) =>
                        setValue('priority', v, { shouldDirty: true }),
                      )}
                    </>
                  ) : null}
                  {kind === 'repetitive' ? (
                    <View
                      style={{
                        ...line,
                        padding: 14,
                        borderRadius: 14,
                        backgroundColor: sage.background,
                      }}
                    >
                      <Repeat size={18} color={sage.active} />
                      <AppText variant="description" style={{ flex: 1, color: sage.active }}>
                        {tr(editing && !editing.continuous ? 'legacy' : 'continuous')}
                      </AppText>
                    </View>
                  ) : null}
                  {feedback}
                </>
              ) : null}
              {confirm ? (
                <AppCard>
                  <AppText>
                    {tr(confirm === 'remove' && kind === 'repetitive' ? 'removeRepeat' : confirm)}
                  </AppText>
                  <View style={line}>
                    <AppButton
                      title={tr('cancel')}
                      variant="secondary"
                      onPress={() => setConfirm('')}
                    />
                    <AppButton
                      title={tr('confirm')}
                      variant="danger"
                      onPress={() =>
                        confirm === 'discard'
                          ? close()
                          : void commit('delete', path + '/' + editing?.id)
                      }
                    />
                  </View>
                </AppCard>
              ) : (
                <>
                  <AppButton title={tr('save')} loading={save.isPending} onPress={submit} />
                  {editing ? (
                    <AppButton
                      variant="ghost"
                      title={tr('delete')}
                      disabled={save.isPending}
                      onPress={() => setConfirm('remove')}
                    />
                  ) : null}
                </>
              )}
            </View>
          </ScreenContainer>
          {editing !== undefined && assistant}
        </Modal>
      </ScreenContainer>
    </ScreenColors.Provider>
  );
}
