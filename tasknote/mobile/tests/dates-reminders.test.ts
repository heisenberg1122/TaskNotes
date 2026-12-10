import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboard, formatDueDate, localDate, taskView, monthCells } from '../services/dates';
import {
  reconcileReminders,
  type Scheduled,
  type NotificationAdapter,
} from '../services/reminder-core';
import type { Task, Note } from '../types';
import { reminderDate, reminderAfterDueChange } from '../services/dates';

test('reminder defaults allow today and use the due day without timezone date shifts', () => {
  const now = new Date(2026, 11, 10, 8, 41, 20);
  const today = reminderDate(undefined, '2026-12-10', now);
  assert.equal(localDate(today), '2026-12-10');
  assert.ok(today.getTime() > now.getTime());
  assert.equal(today.getSeconds(), 0);
  const future = reminderDate(undefined, '2027-01-02', now);
  assert.equal(localDate(future), '2027-01-02');
  assert.equal(future.getHours(), 9);
  const original = new Date(2026, 11, 10, 18, 37).toISOString();
  const shifted = new Date(reminderAfterDueChange(original, '2026-12-10', '2027-01-02')!);
  assert.equal(localDate(shifted), '2027-01-02');
  assert.equal(shifted.getHours(), 18);
  assert.equal(shifted.getMinutes(), 37);
  assert.equal(reminderAfterDueChange(original, '2026-12-11', '2027-01-02'), original);
  assert.equal(reminderAfterDueChange(original, '2026-12-10', undefined), original);
});
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  userId: 'alice',
  taskId: id,
  title: id,
  description: '',
  status: 'PENDING',
  priority: 'MEDIUM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...extra,
});
test('dashboard totals, overdue, upcoming, completed, progress and notes use current data', () => {
  const tasks = [
    task('1', { dueDate: '2026-12-09' }),
    task('2', { status: 'IN_PROGRESS', dueDate: '2026-12-10' }),
    task('3', { status: 'COMPLETED', dueDate: '2026-12-08' }),
    task('4', { dueDate: '2026-12-08' }),
  ];
  const notes = [{ noteId: 'n', isPinned: true, updatedAt: '2026-01-01' }] as Note[];
  const d = dashboard(tasks, notes, new Date(2026, 11, 9, 23, 50));
  assert.equal(d.total, 4);
  assert.equal(d.pending, 2);
  assert.equal(d.inProgress, 1);
  assert.equal(d.completed, 1);
  assert.equal(d.today.length, 1);
  assert.equal(d.upcoming.length, 1);
  assert.equal(d.overdue.length, 1);
  assert.equal(d.progress, 0.25);
  assert.equal(d.pinned.length, 1);
  assert.equal(dashboard([], []).progress, 0);
});
test('calendar uses local dates near midnight and handles leap years/month offsets', () => {
  const date = new Date(2026, 11, 9, 0, 5);
  assert.equal(localDate(date), '2026-12-09');
  assert.equal(taskView([task('a', { dueDate: '2026-12-09' })], 'Today', date).length, 1);
  const feb = monthCells(new Date(2028, 1, 1)).filter(Boolean);
  assert.equal(feb.length, 29);
  assert.equal(feb.at(-1), '2028-02-29');
  assert.equal(monthCells(new Date(2026, 11, 1)).filter((d) => d === null).length, 2);
});
test('formatDueDate returns human-readable localized labels while keeping ISO storage intact', () => {
  const now = new Date(2026, 11, 10, 12, 0);
  assert.equal(formatDueDate('2026-12-10', now), 'Today');
  assert.equal(formatDueDate('2026-12-11', now), 'Tomorrow');
  assert.equal(formatDueDate('2026-12-09', now), 'Yesterday');
  assert.match(formatDueDate('2026-12-20', now), /Dec\s+20|20/);
  assert.match(formatDueDate('2027-01-15', now), /2027/);
});
test('reminders schedule once, reschedule changed time/title and cancel completed/deleted tasks', async () => {
  let scheduled: Scheduled[] = [];
  let count = 0;
  const adapter: NotificationAdapter = {
    async list() {
      return [...scheduled];
    },
    async cancel(id) {
      scheduled = scheduled.filter((s) => s.id !== id);
    },
    async schedule(t) {
      const id = String(++count);
      scheduled.push({ id, userId: t.userId, taskId: t.taskId, at: t.reminderAt, title: t.title });
      return id;
    },
  };
  let t = task('t', { reminderAt: '2027-01-02T10:00:00Z' });
  const now = Date.parse('2027-01-01T00:00:00Z');
  await Promise.all([
    reconcileReminders(adapter, 'alice', [t], true, now),
    reconcileReminders(adapter, 'alice', [t], true, now),
  ]);
  assert.equal(scheduled.length, 1);
  assert.equal(count, 1);
  t = { ...t, reminderAt: '2027-01-03T10:00:00Z' };
  await reconcileReminders(adapter, 'alice', [t], true, now);
  assert.equal(count, 2);
  assert.equal(scheduled.length, 1);
  await reconcileReminders(adapter, 'alice', [{ ...t, status: 'COMPLETED' }], true, now);
  assert.equal(scheduled.length, 0);
  await reconcileReminders(adapter, 'alice', [t], true, now);
  await reconcileReminders(adapter, 'alice', [], true, now);
  assert.equal(scheduled.length, 0);
  await reconcileReminders(adapter, 'alice', [t], true, now);
  await reconcileReminders(adapter, 'alice', [t], false, now);
  assert.equal(scheduled.length, 0);
});
test('past reminders and foreign-user tasks never schedule; foreign notifications stay isolated', async () => {
  let scheduled: Scheduled[] = [{ id: 'foreign', userId: 'bob', taskId: 'b' }];
  const adapter: NotificationAdapter = {
    async list() {
      return scheduled;
    },
    async cancel(id) {
      scheduled = scheduled.filter((s) => s.id !== id);
    },
    async schedule() {
      assert.fail('Should not schedule');
    },
  };
  await reconcileReminders(
    adapter,
    'alice',
    [
      task('past', { reminderAt: '2000-01-01T00:00:00Z' }),
      task('foreign', { userId: 'bob', reminderAt: '2030-01-01T00:00:00Z' }),
    ],
    true,
  );
  assert.equal(scheduled.length, 1);
});
