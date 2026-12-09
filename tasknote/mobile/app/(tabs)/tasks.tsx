import { useState } from 'react';
import { router } from 'expo-router';
import { useRecords, useActions } from '../../hooks/use-data';
import { taskView, type TaskView } from '../../services/dates';
import {
  Screen,
  Heading,
  Button,
  Field,
  Chips,
  TaskCard,
  Skeleton,
  ErrorBox,
  Empty,
  Txt,
  perform,
} from '../../components/ui';
export default function Tasks() {
  const r = useRecords();
  const a = useActions();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<TaskView>('All');
  const [status, setStatus] = useState('Any status');
  const [priority, setPriority] = useState('Any priority');
  const [sort, setSort] = useState('Due date');
  const filtered = taskView(r.tasks, view)
    .filter(
      (t) =>
        (t.title + ' ' + t.description).toLowerCase().includes(search.toLowerCase()) &&
        (status === 'Any status' || t.status === status) &&
        (priority === 'Any priority' || t.priority === priority),
    )
    .sort((a, b) =>
      sort === 'Title'
        ? a.title.localeCompare(b.title)
        : sort === 'Priority'
          ? { HIGH: 0, MEDIUM: 1, LOW: 2 }[a.priority] - { HIGH: 0, MEDIUM: 1, LOW: 2 }[b.priority]
          : sort === 'Recent'
            ? b.updatedAt.localeCompare(a.updatedAt)
            : (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
    );
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title="Your tasks" subtitle="One small step at a time." />
      <Button title="New task" icon="add" onPress={() => router.push('/task/new')} />
      <Field
        label="Search tasks"
        placeholder="Find something to do…"
        value={search}
        onChangeText={setSearch}
      />
      <Chips
        values={['All', 'Today', 'Upcoming', 'Overdue', 'Completed'] as const}
        value={view}
        onChange={setView}
      />
      <Chips
        values={['Any status', 'PENDING', 'IN_PROGRESS', 'COMPLETED']}
        value={status}
        onChange={setStatus}
      />
      <Chips
        values={['Any priority', 'LOW', 'MEDIUM', 'HIGH']}
        value={priority}
        onChange={setPriority}
      />
      <Txt size={12} muted>
        Sort by
      </Txt>
      <Chips values={['Due date', 'Priority', 'Recent', 'Title']} value={sort} onChange={setSort} />
      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : filtered.length ? (
        <>
          <Txt muted size={12}>
            {filtered.length} tasks
          </Txt>
          {filtered.map((t) => (
            <TaskCard
              key={t.taskId}
              task={t}
              onToggle={() =>
                perform(async () => {
                  await a.run(() =>
                    a.data.setStatus(t.taskId, t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'),
                  );
                })
              }
            />
          ))}
        </>
      ) : (
        <Empty title="Nothing here yet" detail="Create a task or adjust your filters." />
      )}
    </Screen>
  );
}
