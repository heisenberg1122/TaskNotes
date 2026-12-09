import { useState } from 'react';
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
  TaskCard,
} from '../../components/ui';
export default function NoteDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRecords();
  const a = useActions();
  const [linking, setLinking] = useState(false);
  const n = r.notes.find((n) => n.noteId === id);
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
  if (!n)
    return (
      <Screen>
        <Heading
          title="Note unavailable"
          subtitle="It may have been deleted or belong to another account."
          back
        />
      </Screen>
    );
  const { userId, noteId, createdAt, updatedAt, ...input } = n;
  const linked = r.tasks.filter((t) => t.linkedNoteId === id);
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title={n.title} subtitle={n.category + (n.isPinned ? ' · Pinned' : '')} back />
      <Card>
        <Txt selectable>{n.content || 'No additional text.'}</Txt>
      </Card>
      <Button
        title="Edit note"
        onPress={() => router.push({ pathname: '/note/edit/[id]', params: { id } })}
      />
      <Button
        title={n.isPinned ? 'Unpin note' : 'Pin note'}
        secondary
        busy={a.busy}
        onPress={() => perform(() => a.saveNote({ ...input, isPinned: !n.isPinned }, id))}
      />
      <Button
        title="Convert to task"
        secondary
        onPress={() => router.push({ pathname: '/task/new', params: { fromNote: id } })}
      />
      <Section title="Linked tasks" />
      {linked.length ? (
        linked.map((t) => <TaskCard key={t.taskId} task={t} />)
      ) : (
        <Txt muted>This note stands on its own.</Txt>
      )}
      <Button
        title={linking ? 'Close task picker' : 'Link to an existing task'}
        secondary
        onPress={() => setLinking((v) => !v)}
      />
      {linking &&
        (r.tasks.length ? (
          r.tasks.map((t) => (
            <Button
              key={t.taskId}
              title={
                t.title + (t.linkedNoteId && t.linkedNoteId !== id ? ' (replace current link)' : '')
              }
              secondary
              disabled={a.busy || t.linkedNoteId === id}
              onPress={() =>
                perform(async () => {
                  await a.run(() => a.data.link(t.taskId, id));
                  setLinking(false);
                })
              }
            />
          ))
        ) : (
          <Txt muted>Create a task first, or use Convert to task above.</Txt>
        ))}
      <Txt muted size={12}>
        Updated {new Date(n.updatedAt).toLocaleString()}
      </Txt>
      <Button
        title="Delete note"
        danger
        disabled={a.busy}
        onPress={() =>
          confirmDelete('note', async () => {
            await a.run(() => a.data.deleteNote(id));
            router.replace('/(tabs)/notes');
          })
        }
      />
    </Screen>
  );
}
