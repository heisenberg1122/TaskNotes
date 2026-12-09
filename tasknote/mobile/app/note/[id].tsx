import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { useApp } from '../../hooks/use-app';
import { useRecords, useActions } from '../../hooks/use-data';
import { notePalette, radius } from '../../theme/tokens';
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
  const { isDark } = useApp();
  const r = useRecords();
  const a = useActions();
  const [linking, setLinking] = useState(false);
  const n = r.notes.find((note) => note.noteId === id);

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
  const tone = notePalette[isDark ? 'dark' : 'light'][n.color];

  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading
        eyebrow={n.category.toUpperCase() + (n.isPinned ? ' · PINNED' : '')}
        title={n.title}
        back
      />

      <View
        style={{
          backgroundColor: tone.bg,
          borderColor: tone.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: 18,
          minHeight: 140,
          gap: 10,
        }}
      >
        <Txt selectable size={15} style={{ lineHeight: 24 }}>
          {n.content || 'No additional text.'}
        </Txt>
      </View>

      <View style={{ gap: 10 }}>
        <Button
          title="Edit note"
          icon="edit"
          onPress={() => router.push({ pathname: '/note/edit/[id]', params: { id } })}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Button
              title={n.isPinned ? 'Unpin note' : 'Pin note'}
              icon={n.isPinned ? 'pinFill' : 'pin'}
              secondary
              compact
              busy={a.busy}
              onPress={() => perform(() => a.saveNote({ ...input, isPinned: !n.isPinned }, id))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Convert to task"
              icon="tasks"
              secondary
              compact
              onPress={() => router.push({ pathname: '/task/new', params: { fromNote: id } })}
            />
          </View>
        </View>
      </View>

      <Section title="Linked tasks" count={linked.length} />
      {linked.length ? (
        <View style={{ gap: 10 }}>
          {linked.map((t) => (
            <TaskCard key={t.taskId} task={t} />
          ))}
        </View>
      ) : (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppIcon name="link" size={16} color={tone.accent} />
            <Txt muted size={14}>
              This note stands on its own.
            </Txt>
          </View>
        </Card>
      )}

      <Button
        title={linking ? 'Close task picker' : 'Link to an existing task'}
        icon="link"
        secondary
        compact
        onPress={() => setLinking((v) => !v)}
      />

      {linking &&
        (r.tasks.length ? (
          <View style={{ gap: 8 }}>
            {r.tasks.map((t) => (
              <Button
                key={t.taskId}
                title={
                  t.title +
                  (t.linkedNoteId && t.linkedNoteId !== id ? ' (replace current link)' : '')
                }
                secondary
                compact
                disabled={a.busy || t.linkedNoteId === id}
                onPress={() =>
                  perform(async () => {
                    await a.run(() => a.data.link(t.taskId, id));
                    setLinking(false);
                  })
                }
              />
            ))}
          </View>
        ) : (
          <Txt muted size={13}>
            Create a task first, or use Convert to task above.
          </Txt>
        ))}

      <Txt muted size={12}>
        Updated {new Date(n.updatedAt).toLocaleString()}
      </Txt>

      <Button
        title="Delete note"
        icon="trash"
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
