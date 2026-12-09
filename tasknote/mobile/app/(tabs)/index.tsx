import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../../hooks/use-app';
import { useRecords, useActions } from '../../hooks/use-data';
import { dashboard } from '../../services/dates';
import {
  Screen,
  Heading,
  Card,
  Txt,
  Button,
  Section,
  TaskCard,
  NoteCard,
  Skeleton,
  Empty,
  ErrorBox,
  perform,
} from '../../components/ui';
export default function Home() {
  const { session, colors: c, isDark } = useApp();
  const r = useRecords();
  const a = useActions();
  const d = dashboard(r.tasks, r.notes);
  const toggle = (id: string) =>
    perform(async () => {
      const t = await a.data.task(id);
      await a.run(() => a.data.setStatus(id, t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'));
    });
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading
        title={`Hello, ${session?.user.name.split(' ')[0] ?? 'there'}.`}
        subtitle={new Date().toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}
      />
      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : (
        <>
          <Card
            style={{ backgroundColor: isDark ? '#203B55' : '#1B4264', borderWidth: 0, padding: 23 }}
          >
            <Txt color="#BED4E7" size={12} bold>
              YOUR DAY, A LITTLE CLEARER
            </Txt>
            <Txt color="#FFFFFF" size={24} bold>
              {d.today.length
                ? `${d.today.length} things to focus on today.`
                : 'Room to make things happen.'}
            </Txt>
            <Txt color="#D9E5EF">
              {d.completed} of {d.total} tasks completed
            </Txt>
            <View
              accessibilityLabel={`${Math.round(d.progress * 100)} percent completed`}
              style={{ height: 7, borderRadius: 8, backgroundColor: '#3D5D78', overflow: 'hidden' }}
            >
              <View
                style={{ height: 7, width: `${d.progress * 100}%`, backgroundColor: c.accent }}
              />
            </View>
            <Txt color="#FFFFFF" size={12}>
              {Math.round(d.progress * 100)}% complete
            </Txt>
          </Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {[
              ['Total', d.total],
              ['Pending', d.pending],
              ['In progress', d.inProgress],
              ['Completed', d.completed],
            ].map(([label, value]) => (
              <View key={label} style={{ width: '47%' }}>
                <Card>
                  <Txt muted size={12}>
                    {label}
                  </Txt>
                  <Txt size={25} bold>
                    {value}
                  </Txt>
                </Card>
              </View>
            ))}
          </View>
          <View style={{ gap: 10 }}>
            <Button title="Create task" icon="add" onPress={() => router.push('/task/new')} />
            <Button
              title="Capture a note"
              icon="document-text-outline"
              secondary
              onPress={() => router.push('/note/new')}
            />
          </View>
          {!!r.reminderError && <ErrorBox message={r.reminderError} />}
          <Section
            title="Today’s focus"
            action="All tasks"
            onPress={() => router.push('/(tabs)/tasks')}
          />
          {d.today.length ? (
            d.today.map((t) => (
              <TaskCard key={t.taskId} task={t} onToggle={() => toggle(t.taskId)} />
            ))
          ) : (
            <Empty title="A clear day" detail="Add a task with today’s date to see it here." />
          )}
          {!!d.overdue.length && (
            <>
              <Section title={`Overdue · ${d.overdue.length}`} />
              {d.overdue.slice(0, 3).map((t) => (
                <TaskCard key={t.taskId} task={t} />
              ))}
            </>
          )}
          <Section title="Coming up" />
          {d.upcoming.length ? (
            d.upcoming.slice(0, 3).map((t) => <TaskCard key={t.taskId} task={t} />)
          ) : (
            <Txt muted>No upcoming deadlines.</Txt>
          )}
          {!!d.pinned.length && (
            <>
              <Section title="Pinned notes" />
              {d.pinned.slice(0, 3).map((n) => (
                <NoteCard key={n.noteId} note={n} />
              ))}
            </>
          )}
          <Section
            title="Recent notes"
            action="View all"
            onPress={() => router.push('/(tabs)/notes')}
          />
          {d.recent.length ? (
            d.recent.map((n) => <NoteCard key={n.noteId} note={n} />)
          ) : (
            <Empty title="Save a thought" detail="Your ideas, class notes and plans belong here." />
          )}
        </>
      )}
    </Screen>
  );
}
