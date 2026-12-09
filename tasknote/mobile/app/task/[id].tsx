import { useLocalSearchParams, router } from 'expo-router';
import { useRecords, useActions } from '../../hooks/use-data';
import {
  Screen,
  Heading,
  Card,
  Txt,
  Button,
  Section,
  ErrorBox,
  Skeleton,
  confirmDelete,
  perform,
} from '../../components/ui';
export default function TaskDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRecords();
  const a = useActions();
  const t = r.tasks.find((t) => t.taskId === id);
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
  if (!t)
    return (
      <Screen>
        <Heading
          title="Task unavailable"
          subtitle="It may have been deleted or belong to another account."
          back
        />
      </Screen>
    );
  const linked = r.notes.find((n) => n.noteId === t.linkedNoteId);
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title={t.title} back />
      <Card>
        <Txt bold>
          {t.status.replaceAll('_', ' ')} · {t.priority} PRIORITY
        </Txt>
        <Txt selectable>{t.description || 'No description added.'}</Txt>
        {t.dueDate && <Txt muted>Due {t.dueDate}</Txt>}
        {t.reminderAt && <Txt muted>Reminder: {new Date(t.reminderAt).toLocaleString()}</Txt>}
        {t.completedAt && <Txt muted>Completed {new Date(t.completedAt).toLocaleString()}</Txt>}
      </Card>
      <Button
        title={t.status === 'COMPLETED' ? 'Reopen task' : 'Mark completed'}
        busy={a.busy}
        onPress={() =>
          perform(() =>
            a.run(() => a.data.setStatus(id, t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED')),
          )
        }
      />
      <Button
        title="Edit task"
        secondary
        onPress={() => router.push({ pathname: '/task/edit/[id]', params: { id } })}
      />
      <Section title="Linked note" />
      {t.linkedNoteId ? (
        <Card>
          {linked ? (
            <>
              <Txt bold>{linked.title}</Txt>
              <Txt muted>{linked.content.slice(0, 160)}</Txt>
              <Button
                title="Open note"
                secondary
                onPress={() =>
                  router.push({ pathname: '/note/[id]', params: { id: linked.noteId } })
                }
              />
            </>
          ) : (
            <Txt muted>This note was removed. Your task is still here.</Txt>
          )}
          <Button
            title="Remove link"
            secondary
            busy={a.busy}
            onPress={() => perform(() => a.run(() => a.data.link(id)))}
          />
        </Card>
      ) : (
        <Card>
          <Txt muted>No note linked.</Txt>
          <Button
            title="Link a note"
            secondary
            onPress={() => router.push({ pathname: '/task/edit/[id]', params: { id } })}
          />
        </Card>
      )}
      <Txt muted size={12}>
        Created {new Date(t.createdAt).toLocaleString()} · Updated{' '}
        {new Date(t.updatedAt).toLocaleString()}
      </Txt>
      <Button
        title="Delete task"
        danger
        disabled={a.busy}
        onPress={() =>
          confirmDelete('task', async () => {
            await a.run(() => a.data.deleteTask(id));
            router.replace('/(tabs)/tasks');
          })
        }
      />
    </Screen>
  );
}
