import { useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useRecords, useActions } from '../../hooks/use-data';
import { useApp } from '../../hooks/use-app';
import { monthCells, localDate, taskView } from '../../services/dates';
import { hapticImpact, hapticSelection } from '../../services/haptics';
import { editorialShadow, radius, useLayout } from '../../theme/tokens';
import { AppIcon } from '../../components/app-icon';
import {
  Screen,
  Heading,
  Txt,
  Section,
  ListGroup,
  TaskCard,
  Skeleton,
  Empty,
  ErrorBox,
  perform,
} from '../../components/ui';

export default function Calendar() {
  const r = useRecords();
  const a = useActions();
  const { colors: c, isDark } = useApp();
  const layout = useLayout();
  const [month, setMonth] = useState(new Date());
  const [selected, setSelected] = useState(localDate());
  const today = localDate();
  const cells = monthCells(month);
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => cells[week * 7 + day] ?? null),
  );
  const tasks = r.tasks.filter((t) => t.dueDate === selected);

  const dateIndicators = new Map<string, string>();
  for (const t of r.tasks) {
    if (!t.dueDate || t.status === 'COMPLETED') continue;
    const prev = dateIndicators.get(t.dueDate);
    if (t.priority === 'HIGH') dateIndicators.set(t.dueDate, c.danger);
    else if (t.priority === 'MEDIUM' && prev !== c.danger) dateIndicators.set(t.dueDate, c.warning);
    else if (!prev) dateIndicators.set(t.dueDate, c.blueText);
  }

  function move(n: number) {
    hapticSelection();
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  }

  const toggle = (id: string, done: boolean) =>
    perform(() => a.run(() => a.data.setStatus(id, done ? 'PENDING' : 'COMPLETED')));

  return (
    <Screen
      refresh={r.refresh}
      refreshing={r.refreshing}
      floating={
        selected !== today ? (
          <View
            pointerEvents="box-none"
            style={{ position: 'absolute', right: layout.horizontalPadding, bottom: 16 }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              onPress={() => {
                hapticImpact();
                setMonth(new Date());
                setSelected(today);
              }}
              style={({ pressed }) => [
                {
                  minHeight: 44,
                  paddingHorizontal: 16,
                  borderRadius: radius.pill,
                  backgroundColor: isDark ? c.elevated : '#181D2B',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  opacity: pressed ? 0.85 : 1,
                },
                editorialShadow(isDark),
              ]}
            >
              <AppIcon name="chevronRight" size={14} color="#FFFFFF" weight="bold" />
              <Txt size={13} weight="700" color="#FFFFFF">
                Today
              </Txt>
            </Pressable>
          </View>
        ) : undefined
      }
    >
      <Heading
        eyebrow={String(month.getFullYear())}
        title="Make space for your day"
        subtitle="Deadlines and schedule at a glance."
      />

      {/* Amie-inspired ultra-clean hairline month grid directly on white */}
      <View
        style={{
          borderTopWidth: StyleSheet.hairlineWidth,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          paddingVertical: 14,
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => move(-1)}
            style={({ pressed }) => ({
              width: layout.minTouchTarget,
              height: layout.minTouchTarget,
              borderRadius: 12,
              backgroundColor: c.surface,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <AppIcon name="chevronLeft" size={18} color={c.ink} />
          </Pressable>

          <Txt size={17} weight="700" color={c.ink}>
            {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </Txt>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => move(1)}
            style={({ pressed }) => ({
              width: layout.minTouchTarget,
              height: layout.minTouchTarget,
              borderRadius: 12,
              backgroundColor: c.surface,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <AppIcon name="chevronRight" size={18} color={c.ink} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row' }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <View key={d} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
              <Txt muted size={11} weight="700">
                {d}
              </Txt>
            </View>
          ))}
        </View>

        <View style={{ gap: 4 }}>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} testID={`calendar-week-${weekIndex}`} style={{ flexDirection: 'row' }}>
              {week.map((date, dayIndex) => {
                const isSelected = date === selected;
                const isToday = date === today;
                const dotColor = date ? dateIndicators.get(date) : undefined;
                return (
                  <View key={date ?? dayIndex} style={{ flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center' }}>
                    {date ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${date}${dotColor ? ', has tasks' : ''}`}
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => {
                          hapticSelection();
                          setSelected(date);
                        }}
                        style={{
                          width: 40,
                          height: 44,
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 12,
                          backgroundColor: isSelected ? c.blue : 'transparent',
                          borderWidth: !isSelected && isToday ? 1.5 : 0,
                          borderColor: c.blueText,
                          gap: 3,
                        }}
                      >
                        <Txt
                          size={14}
                          weight={isSelected || isToday ? '700' : '500'}
                          color={isSelected ? c.blueText : isToday ? c.ink : c.text}
                        >
                          {Number(date.slice(-2))}
                        </Txt>
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 3,
                            backgroundColor: dotColor ?? 'transparent',
                          }}
                        />
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : (
        <>
          <Section
            title={new Date(selected + 'T12:00:00').toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'long',
              day: 'numeric',
            })}
            count={tasks.length}
            action="Add task"
            onPress={() => router.push({ pathname: '/task/new', params: { dueDate: selected } })}
          />
          {tasks.length > 0 ? (
            <ListGroup>
              {tasks.map((t) => (
                <TaskCard
                  key={t.taskId}
                  task={t}
                  onToggle={() => toggle(t.taskId, t.status === 'COMPLETED')}
                />
              ))}
            </ListGroup>
          ) : (
            <Empty
              icon="calendar"
              title="No tasks on this day"
              detail="Add a due date to a task to see it scheduled here."
            />
          )}

          <Section title="Upcoming deadlines" />
          {taskView(r.tasks, 'Upcoming').length > 0 ? (
            <ListGroup>
              {taskView(r.tasks, 'Upcoming')
                .sort((x, y) => x.dueDate!.localeCompare(y.dueDate!))
                .slice(0, 5)
                .map((t) => (
                  <TaskCard
                    key={t.taskId}
                    task={t}
                    onToggle={() => toggle(t.taskId, t.status === 'COMPLETED')}
                  />
                ))}
            </ListGroup>
          ) : (
            <Txt muted size={14}>
              No upcoming deadlines scheduled.
            </Txt>
          )}
        </>
      )}
    </Screen>
  );
}
