import type { Task } from '../types';
export interface Scheduled {
  id: string;
  userId?: string;
  taskId?: string;
  at?: string;
  title?: string;
}
export interface NotificationAdapter {
  list(): Promise<Scheduled[]>;
  cancel(id: string): Promise<void>;
  schedule(task: Task): Promise<string>;
}
let pending: Promise<unknown> = Promise.resolve();
export function reconcileReminders(
  adapter: NotificationAdapter,
  userId: string,
  tasks: Task[],
  enabled: boolean,
  now = Date.now(),
) {
  const next = pending.then(() => reconcile(adapter, userId, tasks, enabled, now));
  pending = next.catch(() => {});
  return next;
}
async function reconcile(
  adapter: NotificationAdapter,
  userId: string,
  tasks: Task[],
  enabled: boolean,
  now: number,
) {
  const wanted = new Map(
    tasks
      .filter(
        (t) =>
          t.userId === userId &&
          enabled &&
          t.status !== 'COMPLETED' &&
          !!t.reminderAt &&
          Date.parse(t.reminderAt) > now,
      )
      .map((t) => [t.taskId, t]),
  );
  for (const scheduled of await adapter.list()) {
    if (scheduled.userId !== userId) continue;
    const t = scheduled.taskId ? wanted.get(scheduled.taskId) : undefined;
    if (t && t.reminderAt === scheduled.at && t.title === scheduled.title) wanted.delete(t.taskId);
    else await adapter.cancel(scheduled.id);
  }
  for (const task of wanted.values()) await adapter.schedule(task);
}
