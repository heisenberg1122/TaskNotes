import { useEffect, useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { useApp } from './use-app';
import type { TaskInput, NoteInput } from '../types';
import { hasPermission, notificationAdapter } from '../services/notifications';
import { reconcileReminders } from '../services/reminder-core';
export function useRecords() {
  const { data, session, notifications, preferencesReady } = useApp();
  const uid = session?.user.userId;
  const tasks = useQuery({
    queryKey: ['tasks', uid],
    queryFn: () => data!.tasks(),
    enabled: !!uid,
  });
  const notes = useQuery({
    queryKey: ['notes', uid],
    queryFn: () => data!.notes(),
    enabled: !!uid,
  });
  const [reminderError, setReminderError] = useState('');
  useEffect(() => {
    if (!uid || !tasks.data || !preferencesReady) return;
    let active = true;
    (async () => {
      const granted = notifications && (await hasPermission());
      await reconcileReminders(notificationAdapter, uid, tasks.data, granted);
      if (active)
        setReminderError(
          notifications && !granted
            ? 'Enable notification permission in device Settings to receive reminders.'
            : '',
        );
    })().catch((e) => {
      if (active) setReminderError('Reminders could not be synced: ' + e.message);
    });
    return () => {
      active = false;
    };
  }, [uid, tasks.data, notifications, preferencesReady]);
  return {
    tasks: tasks.data ?? [],
    notes: notes.data ?? [],
    loading: tasks.isPending || notes.isPending,
    error: (tasks.error ?? notes.error)?.message ?? '',
    refreshing: tasks.isRefetching || notes.isRefetching,
    refresh: () => Promise.all([tasks.refetch(), notes.refetch()]),
    reminderError,
  };
}
export function useActions() {
  const { data, session, notifications } = useApp();
  const qc = useQueryClient();
  async function invalidate() {
    await qc.invalidateQueries({ queryKey: ['tasks', session?.user.userId] });
    await qc.invalidateQueries({ queryKey: ['notes', session?.user.userId] });
  }
  async function sync() {
    if (!session) return;
    try {
      await reconcileReminders(
        notificationAdapter,
        session.user.userId,
        await data!.tasks(),
        notifications && (await hasPermission()),
      );
    } catch (e) {
      Alert.alert('Saved; reminder needs attention', (e as Error).message);
    }
  }
  const action = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => {
      const result = await fn();
      await sync();
      return result;
    },
    onSuccess: invalidate,
  });
  return {
    busy: action.isPending,
    run: <T>(fn: () => Promise<T>) => action.mutateAsync(fn) as Promise<T>,
    saveTask: (v: TaskInput, id?: string) => action.mutateAsync(() => data!.saveTask(v, id)),
    saveNote: (v: NoteInput, id?: string) => action.mutateAsync(() => data!.saveNote(v, id)),
    data: data!,
  };
}
