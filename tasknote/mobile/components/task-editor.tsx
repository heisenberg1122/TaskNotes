import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { AppIcon, type AppIconName } from './app-icon';
import { Screen, Heading, Field, Txt, Button, ErrorBox, Skeleton, Card } from './ui';
import { DateField } from './date-field';
import { useRecords, useActions } from '../hooks/use-data';
import { useApp } from '../hooks/use-app';
import { taskSchema } from '../services/validation';
import { hapticSelection } from '../services/haptics';
import { elevationStyle, radius, useLayout } from '../theme/tokens';
import type { Task, Note, TaskInput, Priority, Status } from '../types';

export function TaskEditorPage({ id, fromNote, draft }: { id?: string; fromNote?: string; draft?: Partial<TaskInput> }) {
  const r = useRecords();
  if (r.loading)
    return (
      <Screen>
        <Skeleton />
      </Screen>
    );
  if (r.error)
    return (
      <Screen>
        <ErrorBox message={r.error} retry={r.refresh} />
      </Screen>
    );
  const task = r.tasks.find((t) => t.taskId === id);
  const note = r.notes.find((n) => n.noteId === fromNote);
  if ((id && !task) || (fromNote && !note))
    return (
      <Screen>
        <Heading title="Record unavailable" back />
        <Txt muted>It may have been deleted or belong to another account.</Txt>
      </Screen>
    );
  return <TaskEditor key={id ?? fromNote ?? 'new'} task={task} from={note} notes={r.notes} draft={draft} />;
}

function TaskEditor({ task, from, notes, draft }: { task?: Task; from?: Note; notes: Note[]; draft?: Partial<TaskInput> }) {
  const a = useActions();
  const app = useApp();
  const { colors: c, isDark } = app;
  const layout = useLayout();
  const [error, setError] = useState('');
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? from?.title ?? draft?.title ?? '',
      description: task?.description ?? from?.content ?? '',
      status: task?.status ?? 'PENDING',
      priority: task?.priority ?? draft?.priority ?? 'MEDIUM',
      dueDate: task?.dueDate ?? draft?.dueDate,
      reminderAt: task?.reminderAt,
      linkedNoteId:
        from?.noteId ??
        (notes.some((n) => n.noteId === task?.linkedNoteId) ? task?.linkedNoteId : undefined),
    },
  });

  const selected = watch('linkedNoteId');
  const currentPriority = watch('priority');
  const currentStatus = watch('status');

  const submit = handleSubmit(async (v) => {
    setError('');
    try {
      if (
        v.reminderAt &&
        v.reminderAt !== task?.reminderAt &&
        Date.parse(v.reminderAt) <= Date.now()
      )
        throw Error('Choose a reminder in the future.');
      if (v.reminderAt && v.status !== 'COMPLETED' && !app.notifications)
        await app.setNotifications(true);
      const saved = await a.run(() =>
        from ? a.data.convert(from.noteId, v) : a.data.saveTask(v, task?.taskId),
      );
      if (task) router.dismissTo({ pathname: '/task/[id]', params: { id: saved.taskId } });
      else router.dismissTo({ pathname: '/(tabs)/tasks', params: { created: saved.taskId } });
    } catch (e) {
      setError((e as Error).message);
    }
  });

  function changeDue(value?: string) {
    const old = watch('dueDate');
    const reminder = watch('reminderAt');
    if (old && value && reminder) {
      const days = Math.round(
        (Date.parse(value + 'T12:00:00Z') - Date.parse(old + 'T12:00:00Z')) / 86400000,
      );
      const shifted = new Date(reminder);
      shifted.setDate(shifted.getDate() + days);
      setValue('reminderAt', shifted.toISOString());
    }
    setValue('dueDate', value, { shouldValidate: true });
  }

  const priorityOptions: {
    value: Priority;
    label: string;
    activeBg: string;
    activeFg: string;
    dotColor: string;
  }[] = [
    { value: 'LOW', label: 'Low', activeBg: c.blue, activeFg: c.blueText, dotColor: c.blueText },
    { value: 'MEDIUM', label: 'Medium', activeBg: c.oat, activeFg: c.oatText, dotColor: c.warning },
    { value: 'HIGH', label: 'High', activeBg: c.dangerSoft, activeFg: c.danger, dotColor: c.danger },
  ];

  const statusOptions: {
    value: Status;
    label: string;
    icon: AppIconName;
    activeBg: string;
    activeFg: string;
  }[] = [
    { value: 'PENDING', label: 'Pending', icon: 'circle', activeBg: c.blue, activeFg: c.blueText },
    {
      value: 'IN_PROGRESS',
      label: 'In progress',
      icon: 'sparkles',
      activeBg: c.lavender,
      activeFg: c.lavenderText,
    },
    {
      value: 'COMPLETED',
      label: 'Completed',
      icon: 'checkCircle',
      activeBg: c.sage,
      activeFg: c.sageText,
    },
  ];

  return (
    <Screen>
      <Heading
        title={task ? 'Edit task' : from ? 'Convert note to task' : 'New task'}
        subtitle={
          from ? 'Your original note stays saved. Adjust details before creating.' : undefined
        }
        back
      />

      <Card style={{ gap: 14 }}>
        <Controller
          control={control}
          name="title"
          render={({ field }) => (
            <Field
              label="Task title"
              placeholder="What needs to get done?"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.title?.message}
              maxLength={160}
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <Field
              label="Description"
              placeholder="Add notes, steps, or context…"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              multiline
              style={{ minHeight: 110 }}
              error={errors.description?.message}
            />
          )}
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={{ gap: 8 }}>
          <Txt size={13} weight="600">
            Priority
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {priorityOptions.map((opt) => {
              const active = currentPriority === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  accessibilityLabel={opt.value}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticSelection();
                    setValue('priority', opt.value);
                  }}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      minHeight: layout.minTouchTarget,
                      paddingHorizontal: 10,
                      paddingVertical: 10,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: active ? opt.activeBg : c.elevated,
                      borderWidth: active ? 1.5 : 1,
                      borderColor: active ? opt.activeFg : c.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      opacity: pressed ? 0.82 : 1,
                    },
                    elevationStyle(1, isDark),
                  ]}
                >
                  {active ? (
                    <AppIcon name="flag" size={13} color={opt.activeFg} weight="semibold" />
                  ) : (
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 3.5,
                        backgroundColor: opt.dotColor,
                      }}
                    />
                  )}
                  <Txt
                    size={13}
                    weight={active ? '700' : '600'}
                    color={active ? opt.activeFg : c.text}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Txt size={13} weight="600">
            Status
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {statusOptions.map((opt) => {
              const active = currentStatus === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  accessibilityLabel={opt.value}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticSelection();
                    setValue('status', opt.value);
                  }}
                  style={({ pressed }) => [
                    {
                      flexGrow: 1,
                      minHeight: layout.minTouchTarget,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: active ? opt.activeBg : c.elevated,
                      borderWidth: active ? 1.5 : 1,
                      borderColor: active ? opt.activeFg : c.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      opacity: pressed ? 0.82 : 1,
                    },
                    elevationStyle(1, isDark),
                  ]}
                >
                  <AppIcon
                    name={opt.icon}
                    size={14}
                    color={active ? opt.activeFg : c.muted}
                    weight={active ? 'semibold' : 'regular'}
                  />
                  <Txt
                    size={13}
                    weight={active ? '700' : '600'}
                    color={active ? opt.activeFg : c.text}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <DateField label="Due date (optional)" value={watch('dueDate')} onChange={changeDue} />
        <DateField
          label="Reminder (optional)"
          value={watch('reminderAt')}
          onChange={(v) => setValue('reminderAt', v, { shouldValidate: true })}
          time
        />
        <Txt muted size={12}>
          Updating the due date shifts an existing reminder by the same number of days. Reminders
          stay local to this device.
        </Txt>
      </Card>

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt weight="600" size={13}>
            Linked note (optional)
          </Txt>
          {!from && selected && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setValue('linkedNoteId', undefined)}
              style={{ paddingVertical: 4, paddingHorizontal: 8 }}
            >
              <Txt size={12} weight="600" color={c.blueText}>
                Remove link
              </Txt>
            </Pressable>
          )}
        </View>
        {from ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppIcon name="notes" size={17} color={c.primary} />
            <Txt weight="600">{from.title}</Txt>
          </View>
        ) : notes.length === 0 ? (
          <Txt muted size={13}>
            No notes available to link yet.
          </Txt>
        ) : (
          <View style={{ gap: 8 }}>
            {notes.map((n) => {
              const isSelected = selected === n.noteId;
              return (
                <Pressable
                  key={n.noteId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    hapticSelection();
                    setValue('linkedNoteId', isSelected ? undefined : n.noteId);
                  }}
                  style={[
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: isSelected ? c.oatSoft : c.elevated,
                      borderWidth: isSelected ? 1.5 : 1,
                      borderColor: isSelected ? c.oatText : c.border,
                      gap: 10,
                    },
                    elevationStyle(1, isDark),
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <AppIcon
                      name="notes"
                      size={17}
                      color={isSelected ? c.oatText : c.muted}
                    />
                    <Txt
                      size={14}
                      weight={isSelected ? '600' : '500'}
                      color={isSelected ? c.oatText : c.text}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {n.title}
                    </Txt>
                  </View>
                  {isSelected && <AppIcon name="checkCircle" size={18} color={c.oatText} />}
                </Pressable>
              );
            })}
          </View>
        )}
      </Card>

      {errors.dueDate && <ErrorBox message={errors.dueDate.message ?? 'Invalid due date.'} />}
      {errors.reminderAt && <ErrorBox message={errors.reminderAt.message ?? 'Invalid reminder.'} />}
      {error && <ErrorBox message={error} />}

      <Button
        title={task ? 'Save changes' : 'Create task'}
        icon={task ? 'check' : 'add'}
        busy={isSubmitting || a.busy}
        onPress={submit}
      />
    </Screen>
  );
}
