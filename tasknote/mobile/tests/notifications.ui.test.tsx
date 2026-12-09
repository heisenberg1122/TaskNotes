import { expect, jest, test } from '@jest/globals';
import { notificationAdapter, setNotificationUser } from '../services/notifications';
import * as Notifications from 'expo-notifications';
test('the native notification bridge cannot recreate reminders after logout', async () => {
  const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
  schedule.mockClear();
  const task = {
    userId: 'alice',
    taskId: 'task',
    title: 'Test',
    description: '',
    status: 'PENDING',
    priority: 'LOW',
    createdAt: '2026-12-09T00:00:00Z',
    updatedAt: '2026-12-09T00:00:00Z',
    reminderAt: '2027-01-01T00:00:00Z',
  } as const;
  setNotificationUser('alice');
  await notificationAdapter.schedule(task);
  expect(schedule).toHaveBeenCalledTimes(1);
  setNotificationUser(null);
  await notificationAdapter.schedule(task);
  expect(schedule).toHaveBeenCalledTimes(1);
});
