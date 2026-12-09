import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppIcon } from './app-icon';
import { router } from 'expo-router';
import { Screen, Heading, Field, Txt, Chips, Button, ErrorBox, Skeleton, Card } from './ui';
import { DateField } from './date-field';
import { useRecords, useActions } from '../hooks/use-data';
import { useApp } from '../hooks/use-app';
import { taskSchema } from '../services/validation';
import { radius } from '../theme/tokens';
import type { Task, Note, TaskInput } from '../types';

export function TaskEditorPage({ id, fromNote }: { id?: string; fromNote?: string }) {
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
  return <TaskEditor key={id ?? fromNote ?? 'new'} task={task} from={note} notes={r.notes} />;
}

function TaskEditor({ task, from, notes }: { task?: Task; from?: Note; notes: Note[] }) {
  const a = useActions();
  const app = useApp();
  const { colors: c } = app;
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
      title: task?.title ?? from?.title ?? '',
      description: task?.description ?? from?.content ?? '',
      status: task?.status ?? 'PENDING',
      priority: task?.priority ?? 'MEDIUM',
      dueDate: task?.dueDate,
      reminderAt: task?.reminderAt,
      linkedNoteId:
        from?.noteId ??
        (notes.some((n) => n.noteId === task?.linkedNoteId) ? task?.linkedNoteId : undefined),
    },
  });

  const selected = watch('linkedNoteId');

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
      router.replace({ pathname: '/task/[id]', params: { id: saved.taskId } });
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

      <Card style={{ gap: 12 }}>
        <Txt size={13} weight="600">
          Priority
        </Txt>
        <Chips
          values={['LOW', 'MEDIUM', 'HIGH'] as const}
          value={watch('priority')}
          onChange={(v) => setValue('priority', v)}
          format={(v) => v[0] + v.slice(1).toLowerCase()}
        />

        <Txt size={13} weight="600" style={{ marginTop: 4 }}>
          Status
        </Txt>
        <Chips
          values={['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const}
          value={watch('status')}
          onChange={(v) => setValue('status', v)}
          format={(v) => (v === 'IN_PROGRESS' ? 'In progress' : v[0] + v.slice(1).toLowerCase())}
        />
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
              <Txt size={12} weight="600" color={c.primary}>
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
                  onPress={() => setValue('linkedNoteId', isSelected ? undefined : n.noteId)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: radius.md,
                    backgroundColor: isSelected ? c.soft : c.bg,
                    borderWidth: 1,
                    borderColor: isSelected ? c.primary : c.border,
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <AppIcon
                      name="notes"
                      size={17}
                      color={isSelected ? c.primary : c.muted}
                    />
                    <Txt
                      size={14}
                      weight={isSelected ? '600' : '400'}
                      color={isSelected ? c.primary : c.text}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {n.title}
                    </Txt>
                  </View>
                  {isSelected && <AppIcon name="checkCircle" size={18} color={c.primary} />}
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
