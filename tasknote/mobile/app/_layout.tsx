import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { ThemeProvider, DefaultTheme, DarkTheme } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AppProvider, useApp } from '../hooks/use-app';
import { Screen, Skeleton, Heading, ErrorBox, Button, perform } from '../components/ui';

function Navigation() {
  const { session, loading, startupError, retry, isDark, colors: c, data, auth, logout } = useApp();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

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

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: c.primary,
      background: c.bg,
      card: c.bg,
      text: c.text,
      border: c.border,
      notification: c.danger,
    },
  };

  // Mount text-heavy screens after fonts load so native text widths are measured correctly.
  if (loading || (!fontsLoaded && !fontError))
    return (
      <Screen>
        <Heading title="TaskNote" subtitle="Preparing your workspace." />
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
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task" />
          <Stack.Screen name="note" />
          <Stack.Screen name="profile" />
          <Stack.Screen
            name="create"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.4, 0.75],
              sheetGrabberVisible: true,
              contentStyle: { backgroundColor: c.bg },
            }}
          />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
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
