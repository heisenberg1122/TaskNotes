import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../hooks/use-app';
import { useRecords, useActions } from '../../hooks/use-data';
import { formatDueDate, localDate, taskView, type TaskView } from '../../services/dates';
import { hapticImpact, hapticSelection, hapticSuccess } from '../../services/haptics';
import { elevationStyle, radius, typography, useLayout } from '../../theme/tokens';
import type { Status, Task } from '../../types';
import { AppIcon } from '../../components/app-icon';
import { QuickAddSheet } from '../../components/quick-add-sheet';
import {
  Screen,
  Heading,
  Card,
  SearchBar,
  Chips,
  Section,
  UndoToast,
  Skeleton,
  ErrorBox,
  Txt,
  perform,
} from '../../components/ui';

function TaskRowItem({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const { colors: c, isDark, reducedMotion } = useApp();
  const layout = useLayout();
  const done = task.status === 'COMPLETED';
  const overdue = !done && !!task.dueDate && task.dueDate < localDate();
  const scale = useRef(new Animated.Value(1)).current;

  function handleToggle() {
    hapticSuccess();
    if (!reducedMotion) {
      Animated.sequence([
        Animated.spring(scale, { toValue: 1.18, useNativeDriver: true, speed: 55 }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }),
      ]).start();
    }
    onToggle();
  }

  const barBg = done
    ? c.surface
    : overdue
      ? c.dangerSoft
      : task.status === 'IN_PROGRESS'
        ? c.lavenderSoft
        : task.priority === 'HIGH'
          ? c.oatSoft
          : task.dueDate
            ? c.blueSoft
            : c.elevated;

  const accentText = done
    ? c.muted
    : overdue
      ? c.danger
      : task.status === 'IN_PROGRESS'
        ? c.lavenderText
        : task.priority === 'HIGH'
          ? c.oatText
          : task.dueDate
            ? c.blueText
            : c.muted;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: barBg,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          paddingLeft: 14,
          paddingRight: 6,
          paddingVertical: 10,
          gap: 10,
          opacity: done ? 0.65 : 1,
        },
        done ? undefined : elevationStyle(1, isDark),
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open task ${task.title}`}
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.taskId } })}
        style={({ pressed }) => ({
          flex: 1,
          gap: 3,
          minHeight: 38,
          justifyContent: 'center',
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Txt
          size={15}
          weight="600"
          color={done ? c.muted : c.ink}
          style={{
            letterSpacing: -0.15,
            textDecorationLine: done ? 'line-through' : 'none',
          }}
          numberOfLines={2}
        >
          {task.title}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {task.dueDate && (
            <Txt size={12} weight="600" color={accentText}>
              {overdue ? `Overdue · ${formatDueDate(task.dueDate)}` : formatDueDate(task.dueDate)}
            </Txt>
          )}
          {task.reminderAt && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <AppIcon name="bell" size={11} color={accentText} />
              <Txt size={12} weight="500" color={accentText}>
                {new Date(task.reminderAt).toLocaleTimeString(undefined, {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Txt>
            </View>
          )}
          {task.priority !== 'LOW' && !done && (
            <Txt size={11} weight="700" color={accentText}>
              {task.priority === 'HIGH' ? 'High priority' : 'Medium'}
            </Txt>
          )}
          {task.linkedNoteId && <AppIcon name="notes" size={12} color={accentText} />}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Complete ${task.title}`}
        onPress={handleToggle}
        style={{
          minWidth: layout.minTouchTarget,
          minHeight: layout.minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={{
            transform: [{ scale }],
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: done ? 0 : 1.75,
            borderColor: accentText,
            backgroundColor: done ? c.sage : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {done && <AppIcon name="check" size={13} color={c.sageText} weight="bold" />}
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default function Tasks() {
  const { colors: c, isDark } = useApp();
  const layout = useLayout();
  const r = useRecords();
  const a = useActions();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<TaskView>('All');
  const [status, setStatus] = useState('Any status');
  const [priority, setPriority] = useState('Any priority');
  const [sort, setSort] = useState('Due date');
  const [showFilters, setShowFilters] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [undo, setUndo] = useState<{ id: string; prev: Status; title: string } | null>(null);
  const { created, view: requestedView } = useLocalSearchParams<{ created?: string; view?: string }>();

  useEffect(() => {
    if (!created && requestedView !== 'Completed') return;
    setSearch('');
    setView(created ? 'All' : 'Completed');
    setSort(created ? 'Due date' : 'Recent');
    setStatus('Any status');
    setPriority('Any priority');
    setShowFilters(false);
    router.setParams({ created: undefined, view: undefined });
  }, [created, requestedView]);

  const activeFilters =
    (status !== 'Any status' ? 1 : 0) +
    (priority !== 'Any priority' ? 1 : 0) +
    (sort !== 'Due date' ? 1 : 0);

  const filtered = useMemo(
    () =>
      taskView(r.tasks, view)
        .filter(
          (t) =>
            (t.title + ' ' + t.description).toLowerCase().includes(search.toLowerCase()) &&
            (status === 'Any status' || t.status === status) &&
            (priority === 'Any priority' || t.priority === priority),
        )
        .sort((x, y) =>
          sort === 'Title'
            ? x.title.localeCompare(y.title)
            : sort === 'Priority'
              ? { HIGH: 0, MEDIUM: 1, LOW: 2 }[x.priority] -
                { HIGH: 0, MEDIUM: 1, LOW: 2 }[y.priority]
              : sort === 'Recent'
                ? y.updatedAt.localeCompare(x.updatedAt)
                : (x.dueDate ?? '9999').localeCompare(y.dueDate ?? '9999'),
        ),
    [r.tasks, view, search, status, priority, sort],
  );

  const toggle = (t: Task) =>
    perform(async () => {
      const next: Status = t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
      await a.run(() => a.data.setStatus(t.taskId, next));
      setUndo({
        id: t.taskId,
        prev: t.status,
        title: next === 'COMPLETED' ? 'Task completed' : 'Task reopened',
      });
    });

  const today = localDate();
  const groups = useMemo(() => {
    if (view !== 'All' || search || sort !== 'Due date') return null;
    return [
      {
        title: 'Overdue',
        items: filtered.filter((t) => t.status !== 'COMPLETED' && !!t.dueDate && t.dueDate < today),
      },
      {
        title: 'Today',
        items: filtered.filter((t) => t.status !== 'COMPLETED' && t.dueDate === today),
      },
      {
        title: 'Upcoming',
        items: filtered.filter((t) => t.status !== 'COMPLETED' && !!t.dueDate && t.dueDate > today),
      },
      {
        title: 'Anytime',
        items: filtered.filter((t) => t.status !== 'COMPLETED' && !t.dueDate),
      },
      {
        title: 'Completed',
        items: filtered.filter((t) => t.status === 'COMPLETED'),
      },
    ].filter((g) => g.items.length > 0);
  }, [view, search, sort, filtered, today]);

  const remainingCount = r.tasks.filter((t) => t.status !== 'COMPLETED').length;
  const completedCount = r.tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <Screen
      refresh={r.refresh}
      refreshing={r.refreshing}
      toast={
        undo ? (
          <UndoToast
            message={undo.title}
            onUndo={() => {
              const u = undo;
              setUndo(null);
              void perform(() => a.run(() => a.data.setStatus(u.id, u.prev)));
            }}
            onDismiss={() => setUndo(null)}
          />
        ) : undefined
      }
    >
      <Heading
        eyebrow="WORKSPACE"
        title="Tasks"
        subtitle={
          r.tasks.length
            ? `${remainingCount} open · ${completedCount} completed`
            : 'Organize deadlines, priorities, and reminders.'
        }
        action={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filter and sort options"
              onPress={() => {
                hapticSelection();
                setShowFilters((v) => !v);
              }}
              style={({ pressed }) => ({
                minHeight: layout.minTouchTarget,
                paddingHorizontal: 12,
                borderRadius: radius.pill,
                backgroundColor: showFilters || activeFilters ? c.lavender : c.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: showFilters || activeFilters ? c.lavenderText : c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <AppIcon
                name="filter"
                size={15}
                color={showFilters || activeFilters ? c.lavenderText : c.muted}
              />
              {activeFilters > 0 && (
                <Txt size={12} weight="700" color={c.lavenderText}>
                  {activeFilters}
                </Txt>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New task"
              onPress={() => {
                hapticImpact();
                setQuickAddOpen(true);
              }}
              style={({ pressed }) => [
                {
                  width: layout.minTouchTarget,
                  height: layout.minTouchTarget,
                  borderRadius: layout.minTouchTarget / 2,
                  backgroundColor: c.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.84 : 1,
                },
                elevationStyle(2, isDark),
              ]}
            >
              <AppIcon name="add" size={20} color={c.onPrimary} weight="semibold" />
            </Pressable>
          </View>
        }
      />

      <SearchBar
        label="Search tasks"
        placeholder="Search tasks…"
        value={search}
        onChangeText={setSearch}
      />

      <Chips
        horizontal
        accent="blue"
        values={['All', 'Today', 'Upcoming', 'Overdue', 'Completed'] as const}
        value={view}
        onChange={(next) => {
          setView(next);
          setStatus('Any status');
          if (next === 'Completed') {
            setSearch('');
            setPriority('Any priority');
            setSort('Recent');
          }
        }}
      />

      {showFilters && (
        <Card style={{ gap: 12 }}>
          <Txt color={c.muted} style={typography.eyebrow}>
            STATUS
          </Txt>
          <Chips
            accent="lavender"
            values={['Any status', 'PENDING', 'IN_PROGRESS', 'COMPLETED']}
            value={status}
            onChange={setStatus}
          />
          <Txt color={c.muted} style={typography.eyebrow}>
            PRIORITY
          </Txt>
          <Chips
            accent="lavender"
            values={['Any priority', 'LOW', 'MEDIUM', 'HIGH']}
            value={priority}
            onChange={setPriority}
          />
          <Txt color={c.muted} style={typography.eyebrow}>
            SORT BY
          </Txt>
          <Chips
            accent="lavender"
            values={['Due date', 'Priority', 'Recent', 'Title']}
            value={sort}
            onChange={setSort}
          />
        </Card>
      )}

      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : filtered.length > 0 ? (
        groups ? (
          <View style={{ gap: 18 }}>
            {groups.map((g) => (
              <View key={g.title} style={{ gap: 8 }}>
                <Section title={g.title} count={g.items.length} />
                <View style={{ gap: 8 }}>
                  {g.items.map((t) => (
                    <TaskRowItem key={t.taskId} task={t} onToggle={() => toggle(t)} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <Txt muted size={12} weight="600">
              {filtered.length} {filtered.length === 1 ? 'task' : 'tasks'}
            </Txt>
            {filtered.map((t) => (
              <TaskRowItem key={t.taskId} task={t} onToggle={() => toggle(t)} />
            ))}
          </View>
        )
      ) : (
        <View
          style={[
            {
              backgroundColor: c.sageSoft,
              borderRadius: radius.xl,
              borderCurve: 'continuous',
              padding: 20,
              gap: 12,
            },
            elevationStyle(1, isDark),
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: c.sage,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="tasks" size={19} color={c.sageText} weight="semibold" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={16} weight="700" color={c.ink}>
                {r.tasks.length === 0 ? 'Nothing on your list yet' : 'No matching tasks'}
              </Txt>
              <Txt size={13} color={c.sageText}>
                {r.tasks.length === 0
                  ? 'Add a task with a due date or reminder to get started.'
                  : 'Try adjusting your search or active filter chips.'}
              </Txt>
            </View>
          </View>
          {r.tasks.length === 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create task"
              onPress={() => router.push('/task/new')}
              style={({ pressed }) => ({
                minHeight: layout.minTouchTarget,
                paddingHorizontal: 16,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                backgroundColor: c.primary,
                alignSelf: 'flex-start',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <AppIcon name="add" size={16} color={c.onPrimary} weight="bold" />
              <Txt size={14} weight="600" color={c.onPrimary}>
                Create task
              </Txt>
            </Pressable>
          )}
        </View>
      )}

      <QuickAddSheet
        visible={quickAddOpen}
        defaultDueDate={view === 'Today' ? today : undefined}
        onClose={() => setQuickAddOpen(false)}
      />
    </Screen>
  );
}
