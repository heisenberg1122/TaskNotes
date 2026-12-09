import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useApp } from '../../hooks/use-app';
import { useRecords, useActions } from '../../hooks/use-data';
import { dashboard, formatDueDate, localDate } from '../../services/dates';
import { hapticImpact, hapticSelection, hapticSuccess } from '../../services/haptics';
import { elevationStyle, notePalette, radius, typography, useLayout } from '../../theme/tokens';
import type { Note, Status, Task } from '../../types';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { BrandLockup } from '../../components/brand-lockup';
import { QuickAddSheet } from '../../components/quick-add-sheet';
import { Txt, UndoToast, Skeleton, ErrorBox, perform } from '../../components/ui';

function buildCalendarStrip(reference: Date) {
  const monthStart = new Date(reference.getFullYear(), reference.getMonth(), 1);
  const start = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth(),
    monthStart.getDate() - monthStart.getDay(),
  );
  const monthEnd = new Date(reference.getFullYear(), reference.getMonth() + 1, 0);
  const end = new Date(monthEnd.getFullYear(), monthEnd.getMonth(), monthEnd.getDate() + 14);
  const days = [];
  for (
    let d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    d <= end;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  ) {
    days.push({
      iso: localDate(d),
      weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString(undefined, { month: 'short' }),
      weekdayFull: d.toLocaleDateString(undefined, { weekday: 'long' }),
      monthDay: d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
      fullLabel: d.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    });
  }
  return days;
}

function EditorialTaskRow({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const { colors: c, reducedMotion } = useApp();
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

  const badgeBg = done
    ? c.sageSoft
    : overdue
      ? c.dangerSoft
      : task.status === 'IN_PROGRESS'
        ? c.lavender
        : task.priority === 'HIGH'
          ? c.oat
          : c.surface;

  const badgeFg = done
    ? c.sageText
    : overdue
      ? c.danger
      : task.status === 'IN_PROGRESS'
        ? c.lavenderText
        : task.priority === 'HIGH'
          ? c.oatText
          : c.blueText;

  const icon: AppIconName = done
    ? 'check'
    : task.reminderAt
      ? 'bell'
      : task.linkedNoteId
        ? 'notes'
        : task.priority === 'HIGH'
          ? 'flag'
          : 'tasks';

  const metaParts: string[] = [];
  if (task.reminderAt) {
    metaParts.push(
      `Reminder ${new Date(task.reminderAt).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })}`,
    );
  } else if (overdue) {
    metaParts.push(`Overdue · ${formatDueDate(task.dueDate!)}`);
  } else if (task.dueDate) {
    metaParts.push(formatDueDate(task.dueDate));
  }
  if (task.priority === 'HIGH' && !done) metaParts.push('High priority');
  if (task.status === 'IN_PROGRESS') metaParts.push('In progress');

  const ringColor = done ? c.sageText : overdue || task.priority === 'HIGH' ? c.danger : c.blueText;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        gap: 12,
      }}
    >
      {/* Structured-inspired soft circular icon accent */}
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: badgeBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon name={icon} size={17} color={badgeFg} weight="semibold" />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open task ${task.title}`}
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.taskId } })}
        style={({ pressed }) => ({
          flex: 1,
          gap: 3,
          minHeight: layout.minTouchTarget - 6,
          justifyContent: 'center',
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Txt
          size={15}
          weight="600"
          color={done ? c.muted : c.ink}
          style={{
            letterSpacing: -0.2,
            textDecorationLine: done ? 'line-through' : 'none',
          }}
          numberOfLines={2}
        >
          {task.title}
        </Txt>
        {(metaParts.length > 0 || task.linkedNoteId) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {metaParts.length > 0 && (
              <Txt size={12} weight="500" color={overdue ? c.danger : c.muted}>
                {metaParts.join(' · ')}
              </Txt>
            )}
            {task.linkedNoteId && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <AppIcon name="notes" size={11} color={c.oatText} />
                <Txt size={11} weight="600" color={c.oatText}>
                  Linked note
                </Txt>
              </View>
            )}
          </View>
        )}
      </Pressable>

      {/* Right-edge completion ring */}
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
            borderColor: ringColor,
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

function EditorialNotePreview({ note, linkedCount }: { note: Note; linkedCount: number }) {
  const { colors: c, isDark } = useApp();
  const tone = notePalette[isDark ? 'dark' : 'light'][note.color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open note ${note.title}`}
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.noteId } })}
      style={({ pressed }) => [
        {
          flex: 1,
          backgroundColor: c.elevated,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          padding: 15,
          minHeight: 146,
          justifyContent: 'space-between',
          gap: 10,
          opacity: pressed ? 0.84 : 1,
        },
        elevationStyle(2, isDark),
      ]}
    >
      <View style={{ gap: 7 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 6,
                backgroundColor: tone.bg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="notes" size={11} color={tone.accent} />
            </View>
            <Txt size={11} weight="600" color={c.muted} numberOfLines={1} style={{ flex: 1 }}>
              {note.category}
            </Txt>
          </View>
          {note.isPinned && <AppIcon name="pinFill" size={12} color={tone.accent} />}
        </View>
        <Txt size={15} weight="700" color={c.ink} numberOfLines={2} style={{ letterSpacing: -0.2 }}>
          {note.title}
        </Txt>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />
        <Txt size={12} muted numberOfLines={3} style={{ lineHeight: 18 }}>
          {note.content || 'Empty note'}
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt size={11} muted>
          {new Date(note.updatedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </Txt>
        {linkedCount > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <AppIcon name="link" size={11} color={tone.accent} />
            <Txt size={11} weight="600" color={tone.accent}>
              {linkedCount}
            </Txt>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function Home() {
  const { session, colors: c, isDark } = useApp();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const r = useRecords();
  const a = useActions();
  const today = localDate();
  const [selectedDay, setSelectedDay] = useState(today);
  const selectedDayRef = useRef(today);
  function selectDay(day: string) {
    if (selectedDayRef.current !== day) {
      selectedDayRef.current = day;
      setSelectedDay(day);
    }
  }
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [undo, setUndo] = useState<{ id: string; prev: Status; title: string } | null>(null);
  const stripRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const didInitialScroll = useRef(false);

  const d = useMemo(() => dashboard(r.tasks, r.notes), [r.tasks, r.notes]);
  const stripDays = useMemo(() => buildCalendarStrip(new Date()), []);
  const todayIndex = useMemo(
    () =>
      Math.max(
        0,
        stripDays.findIndex((day) => day.iso === today),
      ),
    [stripDays, today],
  );
  const selectedMeta =
    stripDays.find((day) => day.iso === selectedDay) ?? stripDays[todayIndex] ?? stripDays[0];

  const usableWidth = Math.min(
    layout.width - layout.horizontalPadding * 2,
    layout.maxContentWidth ?? layout.width,
  );
  const daySlotWidth = Math.max(46, Math.floor((usableWidth - 16) / 7));

  function scrollToIndex(index: number, animated: boolean) {
    const targetX = Math.max(0, index * daySlotWidth);
    stripRef.current?.scrollTo({ x: targetX, animated });
  }

  function jumpToToday() {
    hapticSelection();
    selectDay(today);
    scrollToIndex(todayIndex, true);
  }

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of r.tasks) {
      if (!t.dueDate) continue;
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [r.tasks]);

  const dayTasks = useMemo(() => {
    const forDay = r.tasks.filter((t) => t.dueDate === selectedDay);
    if (selectedDay === today) {
      const overdue = r.tasks.filter(
        (t) => t.status !== 'COMPLETED' && !!t.dueDate && t.dueDate < today,
      );
      const undated =
        forDay.length === 0 && overdue.length === 0
          ? r.tasks.filter((t) => !t.dueDate && t.status !== 'COMPLETED').slice(0, 5)
          : [];
      return [...overdue, ...forDay, ...undated].sort((x, y) => {
        if (x.status === 'COMPLETED' && y.status !== 'COMPLETED') return 1;
        if (x.status !== 'COMPLETED' && y.status === 'COMPLETED') return -1;
        if (x.reminderAt && y.reminderAt) return x.reminderAt.localeCompare(y.reminderAt);
        if (x.reminderAt) return -1;
        if (y.reminderAt) return 1;
        return (
          { HIGH: 0, MEDIUM: 1, LOW: 2 }[x.priority] - { HIGH: 0, MEDIUM: 1, LOW: 2 }[y.priority]
        );
      });
    }
    return forDay;
  }, [r.tasks, selectedDay, today]);

  const linkCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of r.tasks) {
      if (t.linkedNoteId) map.set(t.linkedNoteId, (map.get(t.linkedNoteId) ?? 0) + 1);
    }
    return map;
  }, [r.tasks]);

  const toggle = (id: string) =>
    perform(async () => {
      const t = await a.data.task(id);
      const next: Status = t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
      await a.run(() => a.data.setStatus(id, next));
      setUndo({
        id,
        prev: t.status,
        title: next === 'COMPLETED' ? 'Task completed' : 'Task reopened',
      });
    });

  const initial = (session?.user.name.trim()[0] ?? 'T').toUpperCase();
  const pct = d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0;
  const featuredNotes = d.pinned.length > 0 ? d.pinned.slice(0, 2) : d.recent.slice(0, 2);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: layout.horizontalPadding,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 20) + 28,
            gap: 20,
            width: '100%',
            maxWidth: layout.maxContentWidth,
            alignSelf: 'center',
          }}
          refreshControl={
            <RefreshControl
              refreshing={r.refreshing}
              onRefresh={() => void r.refresh()}
              tintColor={c.primary}
            />
          }
        >
          {/* Editorial Top Bar: Minimal Brand + Single Coherent Quick-Create & Profile */}
          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <BrandLockup />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open profile"
                  onPress={() => router.push('/profile')}
                  style={({ pressed }) => ({
                    width: layout.minTouchTarget,
                    height: layout.minTouchTarget,
                    borderRadius: layout.minTouchTarget / 2,
                    backgroundColor: c.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: c.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Txt size={14} weight="700" color={c.ink}>
                    {initial}
                  </Txt>
                </Pressable>
              </View>
            </View>

            {/* Refined Editorial Greeting + Contrasting Weight Date Headline */}
            <View style={{ gap: 2 }}>
              <Txt size={14} weight="500" color={c.muted}>
                Hello, {session?.user.name.split(' ')[0] ?? 'there'}.
              </Txt>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open full calendar"
                  onPress={() => router.push('/(tabs)/calendar')}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: layout.minTouchTarget,
                    alignItems: 'flex-start',
                    gap: 2,
                  }}
                >
                  <Txt size={13} weight="500" color={c.muted}>
                    {selectedMeta.weekdayFull}
                  </Txt>
                  <Txt size={28} weight="700" color={c.ink} style={{ letterSpacing: -0.4 }}>
                    {selectedMeta.monthDay}
                  </Txt>
                </Pressable>
                {selectedDay !== today && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Return to today"
                    onPress={jumpToToday}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    style={{
                      minHeight: 32,
                      paddingHorizontal: 11,
                      borderRadius: radius.pill,
                      backgroundColor: c.blue,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Txt size={12} weight="600" color={c.blueText}>
                      Today
                    </Txt>
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {/* Level 2 Raised White Scrollable Full-Month Calendar Strip */}
          <View
            style={[
              {
                backgroundColor: c.elevated,
                borderRadius: radius.xl,
                borderCurve: 'continuous',
                paddingVertical: 10,
                flexGrow: 0,
                flexShrink: 0,
              },
              elevationStyle(2, isDark),
            ]}
          >
            <ScrollView
              ref={stripRef}
              horizontal
              accessibilityLabel="Swipe to select a date"
              showsHorizontalScrollIndicator={false}
              snapToInterval={daySlotWidth}
              decelerationRate="fast"
              scrollEventThrottle={32}
              onScroll={(event) => {
                const index = Math.max(
                  0,
                  Math.min(
                    stripDays.length - 1,
                    Math.round(event.nativeEvent.contentOffset.x / daySlotWidth),
                  ),
                );
                const day = stripDays[index];
                if (day) selectDay(day.iso);
              }}
              style={{ flexGrow: 0, flexShrink: 0 }}
              contentContainerStyle={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: (usableWidth - daySlotWidth) / 2,
              }}
              onContentSizeChange={(contentWidth) => {
                if (!didInitialScroll.current && contentWidth > usableWidth) {
                  didInitialScroll.current = true;
                  scrollToIndex(todayIndex, false);
                }
              }}
            >
              {stripDays.map((day, index) => {
                const selected = day.iso === selectedDay;
                const isToday = day.iso === today;
                const isFirstOfMonth = day.dayNum === 1;
                const dayList = tasksByDate.get(day.iso) ?? [];
                const hasActive = dayList.some((t) => t.status !== 'COMPLETED');
                const hasDone = dayList.some((t) => t.status === 'COMPLETED');
                return (
                  <Pressable
                    key={day.iso}
                    accessibilityRole="button"
                    accessibilityLabel={`${day.fullLabel}${dayList.length ? `, ${dayList.length} tasks` : ''}`}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      hapticSelection();
                      selectDay(day.iso);
                      scrollToIndex(index, true);
                    }}
                    style={{
                      width: daySlotWidth,
                      minHeight: 62,
                      alignSelf: 'center',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: selected ? c.blue : 'transparent',
                      gap: 4,
                    }}
                  >
                    <Txt
                      size={11}
                      weight="600"
                      color={selected ? c.blueText : isFirstOfMonth ? c.ink : c.muted}
                    >
                      {isFirstOfMonth ? day.monthShort : day.weekday.slice(0, 3)}
                    </Txt>
                    <Txt
                      size={16}
                      weight={selected || isToday ? '700' : '500'}
                      color={selected ? c.blueText : isToday ? c.ink : c.text}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {day.dayNum}
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 3, height: 5, alignItems: 'center' }}>
                      {hasActive && (
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 2.5,
                            backgroundColor: selected ? c.blueText : c.ink,
                          }}
                        />
                      )}
                      {hasDone && (
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 2.5,
                            backgroundColor: c.sageText,
                          }}
                        />
                      )}
                      {!hasActive && !hasDone && isToday && (
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 2.5,
                            backgroundColor: selected ? c.blueText : c.muted,
                          }}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {r.loading ? (
            <Skeleton />
          ) : r.error ? (
            <ErrorBox message={r.error} retry={r.refresh} />
          ) : (
            <>
              {/* Contextual Daily Focus / Soft Sage Progress (Never shows sad 0% dashboard card!) */}
              {d.total > 0 ? (
                <View
                  style={[
                    {
                      backgroundColor: c.sageSoft,
                      borderRadius: radius.lg,
                      borderCurve: 'continuous',
                      paddingHorizontal: 16,
                      paddingVertical: 14,
                      gap: 10,
                    },
                    elevationStyle(1, isDark),
                  ]}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <View
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 11,
                          backgroundColor: c.sage,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <AppIcon name="check" size={16} color={c.sageText} weight="bold" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt size={15} weight="700" color={c.ink} style={{ letterSpacing: -0.2 }}>
                          {d.completed} of {d.total} completed
                        </Txt>
                        <Txt size={12} weight="500" color={c.sageText}>
                          {d.overdue.length > 0
                            ? `${d.overdue.length} overdue · ${d.today.filter((t) => t.status !== 'COMPLETED').length} due today`
                            : `${d.total - d.completed} remaining`}
                        </Txt>
                      </View>
                    </View>
                    <Txt
                      size={17}
                      weight="700"
                      color={c.sageText}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {pct}%
                    </Txt>
                  </View>
                  <View
                    accessibilityLabel={`${pct} percent completed`}
                    style={{
                      height: 5,
                      borderRadius: radius.pill,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(31,81,55,0.12)',
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        height: 5,
                        width: `${pct}%`,
                        borderRadius: radius.pill,
                        backgroundColor: c.sageText,
                      }}
                    />
                  </View>
                </View>
              ) : (
                /* Curated, compact Soft Sage focus invitation for an empty account */
                <View
                  style={[
                    {
                      backgroundColor: c.sageSoft,
                      borderRadius: radius.xl,
                      borderCurve: 'continuous',
                      padding: 18,
                      gap: 14,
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
                      <Txt size={16} weight="700" color={c.ink} style={{ letterSpacing: -0.25 }}>
                        A calm slate for {selectedMeta.weekdayFull}
                      </Txt>
                      <Txt size={13} color={c.sageText}>
                        Start with one task to organize your day.
                      </Txt>
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Create task"
                    onPress={() => {
                      hapticImpact();
                      router.push('/task/new');
                    }}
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
                </View>
              )}

              {!!r.reminderError && <ErrorBox message={r.reminderError} />}

              {/* Tasks Section (Clean Level 0 hairline list on Pure White — only shown when account has tasks) */}
              {d.total > 0 && (
                <View style={{ gap: 6 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Txt style={typography.sectionTitle}>
                        {selectedDay === today ? "Today's focus" : selectedMeta.monthDay}
                      </Txt>
                      <Txt size={13} weight="600" color={c.muted}>
                        {dayTasks.length}
                      </Txt>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        selectedDay === today ? router.push('/(tabs)/tasks') : jumpToToday()
                      }
                      style={{
                        minHeight: layout.minTouchTarget,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 2,
                      }}
                    >
                      <Txt size={13} weight="600" color={c.blueText}>
                        {selectedDay === today ? 'All tasks' : 'Back to today'}
                      </Txt>
                      <AppIcon name="chevronRight" size={14} color={c.blueText} />
                    </Pressable>
                  </View>

                  {dayTasks.length > 0 ? (
                    <View
                      style={{
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderColor: c.border,
                      }}
                    >
                      {dayTasks.map((t, idx) => (
                        <View key={t.taskId}>
                          {idx > 0 && (
                            <View
                              style={{
                                height: StyleSheet.hairlineWidth,
                                backgroundColor: c.border,
                                marginLeft: 50,
                              }}
                            />
                          )}
                          <EditorialTaskRow task={t} onToggle={() => toggle(t.taskId)} />
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View
                      style={{
                        paddingVertical: 14,
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderColor: c.border,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Txt size={14} muted>
                        Nothing scheduled for {selectedMeta.monthDay}.
                      </Txt>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setQuickAddOpen(true)}
                        style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 }}
                      >
                        <Txt size={13} weight="600" color={c.blueText}>
                          Add
                        </Txt>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}

              {/* Editorial Notes Section (Warm Oat invitation when empty; Level 2 raised stationery previews when populated) */}
              <View style={{ gap: 10 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Txt style={typography.sectionTitle}>
                    {d.pinned.length > 0 ? 'Pinned notes' : 'Your notes'}
                  </Txt>
                  {r.notes.length > 0 && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push('/(tabs)/notes')}
                      style={{
                        minHeight: layout.minTouchTarget,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 2,
                      }}
                    >
                      <Txt size={13} weight="600" color={c.blueText}>
                        All notes
                      </Txt>
                      <AppIcon name="chevronRight" size={14} color={c.blueText} />
                    </Pressable>
                  )}
                </View>

                {featuredNotes.length > 0 ? (
                  <View
                    style={{
                      flexDirection:
                        layout.noteColumns === 2 && featuredNotes.length === 2 ? 'row' : 'column',
                      gap: 12,
                    }}
                  >
                    {featuredNotes.map((n) => (
                      <EditorialNotePreview
                        key={n.noteId}
                        note={n}
                        linkedCount={linkCounts.get(n.noteId) ?? 0}
                      />
                    ))}
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Create your first note"
                    onPress={() => {
                      hapticImpact();
                      router.push('/note/new');
                    }}
                    style={({ pressed }) => [
                      {
                        backgroundColor: c.oatSoft,
                        borderRadius: radius.xl,
                        borderCurve: 'continuous',
                        padding: 18,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 14,
                        opacity: pressed ? 0.86 : 1,
                      },
                      elevationStyle(1, isDark),
                    ]}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 13,
                        backgroundColor: c.oat,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppIcon name="notes" size={19} color={c.oatText} weight="semibold" />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt size={15} weight="700" color={c.ink} style={{ letterSpacing: -0.2 }}>
                        Capture a thought
                      </Txt>
                      <Txt size={13} color={c.oatText}>
                        Write notes and link them directly to your tasks.
                      </Txt>
                    </View>
                    <AppIcon name="chevronRight" size={16} color={c.oatText} weight="semibold" />
                  </Pressable>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {undo && (
        <UndoToast
          message={undo.title}
          onUndo={() => {
            const u = undo;
            setUndo(null);
            void perform(() => a.run(() => a.data.setStatus(u.id, u.prev)));
          }}
          onDismiss={() => setUndo(null)}
        />
      )}

      <QuickAddSheet
        visible={quickAddOpen}
        defaultDueDate={selectedDay}
        onClose={() => setQuickAddOpen(false)}
      />
    </SafeAreaView>
  );
}
