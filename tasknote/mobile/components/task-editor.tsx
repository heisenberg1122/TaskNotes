import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Screen, Heading, Field, Txt, Chips, Button, ErrorBox, Skeleton } from './ui';
import { DateField } from './date-field';
import { useRecords, useActions } from '../hooks/use-data';
import { useApp } from '../hooks/use-app';
import { taskSchema } from '../services/validation';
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
    const old = watch('dueDate'),
      reminder = watch('reminderAt');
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
        title={task ? 'Edit task' : from ? 'Turn thought into action' : 'A new little step'}
        subtitle={from ? 'Your note stays saved. Adjust the task before creating it.' : undefined}
        back
      />
      <Controller
        control={control}
        name="title"
        render={({ field }) => (
          <Field
            label="Task title"
            placeholder="What needs doing?"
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
            placeholder="A little more detail…"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            multiline
            style={{ minHeight: 130 }}
            error={errors.description?.message}
          />
        )}
      />
      <Txt size={13} bold>
        Status
      </Txt>
      <Chips
        values={['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const}
        value={watch('status')}
        onChange={(v) => setValue('status', v)}
      />
      <Txt size={13} bold>
        Priority
      </Txt>
      <Chips
        values={['LOW', 'MEDIUM', 'HIGH'] as const}
        value={watch('priority')}
        onChange={(v) => setValue('priority', v)}
      />
      <DateField label="Due date (optional)" value={watch('dueDate')} onChange={changeDue} />
      <DateField
        label="Reminder (optional)"
        value={watch('reminderAt')}
        onChange={(v) => setValue('reminderAt', v, { shouldValidate: true })}
        time
      />
      <Txt muted size={12}>
        Changing the due date moves an existing reminder by the same number of calendar days.
        Reminders are local to this device.
      </Txt>
      <Txt bold size={13}>
        Linked note (optional)
      </Txt>
      {from ? (
        <Txt>{from.title}</Txt>
      ) : (
        <>
          <Button
            title={selected ? 'Remove note link' : 'No note linked'}
            secondary
            disabled={!selected}
            onPress={() => setValue('linkedNoteId', undefined)}
          />
          {notes.map((n) => (
            <Button
              key={n.noteId}
              title={(selected === n.noteId ? '✓ ' : '') + n.title}
              secondary
              onPress={() => setValue('linkedNoteId', n.noteId)}
            />
          ))}
        </>
      )}
      {errors.dueDate && <ErrorBox message={errors.dueDate.message ?? 'Invalid due date.'} />}
      {errors.reminderAt && <ErrorBox message={errors.reminderAt.message ?? 'Invalid reminder.'} />}
      {error && <ErrorBox message={error} />}
      <Button
        title={task ? 'Save changes' : 'Create task'}
        busy={isSubmitting || a.busy}
        onPress={submit}
      />
    </Screen>
  );
}
