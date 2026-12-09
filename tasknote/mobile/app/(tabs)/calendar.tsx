import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRecords } from '../../hooks/use-data';
import { useApp } from '../../hooks/use-app';
import { monthCells, localDate, taskView } from '../../services/dates';
import {
  Screen,
  Heading,
  Card,
  Txt,
  Button,
  Section,
  TaskCard,
  Skeleton,
  Empty,
  ErrorBox,
} from '../../components/ui';
export default function Calendar() {
  const r = useRecords();
  const { colors: c } = useApp();
  const [month, setMonth] = useState(new Date());
  const [selected, setSelected] = useState(localDate());
  const cells = monthCells(month);
  const tasks = r.tasks.filter((t) => t.dueDate === selected);
  const dates = new Set(r.tasks.map((t) => t.dueDate));
  function move(n: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  }
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title="Make space for your day" subtitle="Deadlines, with a little perspective." />
      <Card>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <Button title="‹" secondary onPress={() => move(-1)} />
          <Txt bold>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Txt>
          <Button title="›" secondary onPress={() => move(1)} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
              <Txt muted size={12}>
                {d}
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((date, i) => (
            <View key={date ?? i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
              {date ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${date}${dates.has(date) ? ', has tasks' : ''}`}
                  accessibilityState={{ selected: date === selected }}
                  onPress={() => setSelected(date)}
                  style={{
                    width: '100%',
                    minHeight: 48,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 12,
                    backgroundColor: date === selected ? c.primary : undefined,
                  }}
                >
                  <Txt
                    color={date === selected ? c.bg : date === localDate() ? c.primary : c.text}
                    bold={date === localDate()}
                  >
                    {Number(date.slice(-2))}
                  </Txt>
                  <View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 3,
                      backgroundColor: dates.has(date) ? c.accent : 'transparent',
                    }}
                  />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
        <Button
          title="Today"
          secondary
          onPress={() => {
            setMonth(new Date());
            setSelected(localDate());
          }}
        />
      </Card>
      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : (
        <>
          <Section
            title={new Date(selected + 'T12:00:00').toLocaleDateString(undefined, {
              month: 'long',
              day: 'numeric',
            })}
          />
          {tasks.length ? (
            tasks.map((t) => <TaskCard key={t.taskId} task={t} />)
          ) : (
            <Empty title="No tasks on this day" detail="Set a due date when creating a task." />
          )}
          <Section title="Upcoming deadlines" />
          {taskView(r.tasks, 'Upcoming')
            .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
            .slice(0, 5)
            .map((t) => (
              <TaskCard key={t.taskId} task={t} />
            ))}
        </>
      )}
    </Screen>
  );
}
