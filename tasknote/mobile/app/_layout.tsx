import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../hooks/use-app';
import { Screen, Skeleton, Heading, ErrorBox, Button, perform } from '../components/ui';
function Navigation() {
  const { session, loading, startupError, retry, isDark, data, auth, logout } = useApp();
  useEffect(() => {
    if (!session) return;
    async function open(r: Notifications.NotificationResponse) {
      const d = r.notification.request.content.data;
      if (!d || d.userId !== session!.user.userId || typeof d.taskId !== 'string') return;
      try {
        await data!.task(d.taskId);
        router.push({ pathname: '/task/[id]', params: { id: d.taskId } });
      } catch {
        /* Deleted/foreign notifications cannot open data. */
      }
    }
    const sub = Notifications.addNotificationResponseReceivedListener((r) => void open(r));
    void Notifications.getLastNotificationResponseAsync().then((r) => {
      if (r) void open(r);
    });
    return () => sub.remove();
  }, [session?.user.userId, data]);
  if (loading)
    return (
      <Screen>
        <Heading title="TaskNote" subtitle="A little clarity for your day." />
        <Skeleton />
      </Screen>
    );
  if (startupError)
    return (
      <Screen>
        <Heading title="Let’s get connected" />
        <ErrorBox message={startupError} retry={retry} />
        {auth && <Button title="Return to sign in" secondary onPress={() => perform(logout)} />}
      </Screen>
    );
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task" />
          <Stack.Screen name="note" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
export default function Root() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Navigation />
      </AppProvider>
    </SafeAreaProvider>
  );
}
