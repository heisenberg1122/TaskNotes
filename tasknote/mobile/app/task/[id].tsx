import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { useApp } from '../../hooks/use-app';
import { useRecords, useActions } from '../../hooks/use-data';
import { formatDueDate } from '../../services/dates';
import { radius } from '../../theme/tokens';
import {
  Screen,
  Heading,
  Card,
  Txt,
  Button,
  Section,
  PriorityBadge,
  ErrorBox,
  Skeleton,
  confirmDelete,
  perform,
} from '../../components/ui';

export default function TaskDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: c } = useApp();
  const r = useRecords();
  const a = useActions();
  const t = r.tasks.find((task) => task.taskId === id);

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
  const done = t.status === 'COMPLETED';

  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title={t.title} back />

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              backgroundColor: done ? c.successSoft : c.soft,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: radius.pill,
            }}
          >
            <Txt size={12} weight="600" color={done ? c.success : c.primary}>
              {t.status.replaceAll('_', ' ')}
            </Txt>
          </View>
          <PriorityBadge priority={t.priority} />
        </View>

        <Txt selectable size={15} muted={!t.description}>
          {t.description || 'No description added.'}
        </Txt>

        <View style={{ gap: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: c.border }}>
          {t.dueDate && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="calendar" size={16} color={c.primary} />
              <Txt muted size={13}>
                Due {formatDueDate(t.dueDate)}
              </Txt>
            </View>
          )}
          {t.reminderAt && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="bell" size={16} color={c.primary} />
              <Txt muted size={13}>
                Reminder: {new Date(t.reminderAt).toLocaleString()}
              </Txt>
            </View>
          )}
          {t.completedAt && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="checkCircle" size={16} color={c.success} />
              <Txt muted size={13}>
                Completed {new Date(t.completedAt).toLocaleString()}
              </Txt>
            </View>
          )}
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        <Button
          title={done ? 'Reopen task' : 'Mark completed'}
          icon={done ? 'refresh' : 'checkCircle'}
          busy={a.busy}
          onPress={() =>
            perform(() =>
              a.run(() => a.data.setStatus(id, done ? 'PENDING' : 'COMPLETED')),
            )
          }
        />
        <Button
          title="Edit task"
          icon="edit"
          secondary
          onPress={() => router.push({ pathname: '/task/edit/[id]', params: { id } })}
        />
      </View>

      <Section title="Linked note" />
      {t.linkedNoteId ? (
        <Card>
          {linked ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppIcon name="notes" size={18} color={c.primary} />
                <Txt bold size={16} style={{ flex: 1 }}>
                  {linked.title}
                </Txt>
              </View>
              <Txt muted size={14}>
                {linked.content.slice(0, 160) || 'No additional text.'}
              </Txt>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Open note"
                    secondary
                    compact
                    onPress={() =>
                      router.push({ pathname: '/note/[id]', params: { id: linked.noteId } })
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Remove link"
                    secondary
                    compact
                    busy={a.busy}
                    onPress={() => perform(() => a.run(() => a.data.link(id)))}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <Txt muted>This note was removed. Your task is still here.</Txt>
              <Button
                title="Remove link"
                secondary
                compact
                busy={a.busy}
                onPress={() => perform(() => a.run(() => a.data.link(id)))}
              />
            </>
          )}
        </Card>
      ) : (
        <Card>
          <Txt muted size={14}>
            No note linked.
          </Txt>
          <Button
            title="Link a note"
            icon="link"
            secondary
            compact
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
        icon="trash"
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
