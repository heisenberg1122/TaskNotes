import type { Task, Note } from '../types';
export function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function formatDueDate(isoDate: string, now = new Date()) {
  const today = localDate(now);
  if (isoDate === today) return 'Today';
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (isoDate === localDate(tomorrow)) return 'Tomorrow';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isoDate === localDate(yesterday)) return 'Yesterday';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const parsed = new Date(y, m - 1, d);
  return parsed.toLocaleDateString(
    undefined,
    y === now.getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' },
  );
}
export type TaskView = 'All' | 'Today' | 'Upcoming' | 'Overdue' | 'Completed';
export function taskView(tasks: Task[], view: TaskView, now = new Date()) {
  const today = localDate(now);
  return tasks.filter(
    (t) =>
      view === 'All' ||
      (view === 'Completed'
        ? t.status === 'COMPLETED'
        : t.status !== 'COMPLETED' &&
          !!t.dueDate &&
          (view === 'Today'
            ? t.dueDate === today
            : view === 'Upcoming'
              ? t.dueDate > today
              : t.dueDate < today)),
  );
}
export function dashboard(tasks: Task[], notes: Note[], now = new Date()) {
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  return {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === 'PENDING').length,
    inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    completed,
    today: taskView(tasks, 'Today', now),
    upcoming: taskView(tasks, 'Upcoming', now).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!)),
    overdue: taskView(tasks, 'Overdue', now),
    progress: tasks.length ? completed / tasks.length : 0,
    recent: [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3),
    pinned: notes.filter((n) => n.isPinned),
  };
}
export function monthCells(month: Date): (string | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return [
    ...Array(first.getDay()).fill(null),
    ...Array.from({ length: days }, (_, i) =>
      localDate(new Date(month.getFullYear(), month.getMonth(), i + 1)),
    ),
  ];
}
