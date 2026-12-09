import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { NotificationAdapter } from './reminder-core';
let notificationUser: string | null = null;
export function setNotificationUser(userId: string | null) {
  notificationUser = userId;
}
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export async function requestPermission() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('task-reminders', {
      name: 'Task reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
export async function hasPermission() {
  return (await Notifications.getPermissionsAsync()).granted;
}
export const notificationAdapter: NotificationAdapter = {
  async list() {
    return (await Notifications.getAllScheduledNotificationsAsync()).map((n) => ({
      id: n.identifier,
      userId: n.content.data?.userId as string | undefined,
      taskId: n.content.data?.taskId as string | undefined,
      at: n.content.data?.at as string | undefined,
      title: n.content.title ?? undefined,
    }));
  },
  cancel: Notifications.cancelScheduledNotificationAsync,
  schedule(task) {
    // A request that finished after logout must not recreate that user's reminders.
    if (task.userId !== notificationUser) return Promise.resolve('');
    return Notifications.scheduleNotificationAsync({
      content: {
        title: task.title,
        body: 'Your TaskNote reminder is due.',
        data: { userId: task.userId, taskId: task.taskId, at: task.reminderAt },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(task.reminderAt!),
        channelId: 'task-reminders',
      },
    });
  },
};
