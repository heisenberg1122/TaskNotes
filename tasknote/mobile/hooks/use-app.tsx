import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Appearance, AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AuthService, DataService, Session } from '../types';
import { readConfig, type Config } from '../services/config';
import { MockAuth } from '../services/auth-core';
import { CognitoAuth } from '../services/cloud-auth';
import { CloudData } from '../services/cloud-data';
import { LocalData } from '../services/local-data';
import {
  notificationAdapter,
  requestPermission,
  setNotificationUser,
} from '../services/notifications';
import { reconcileReminders } from '../services/reminder-core';
import { light, dark, type ThemeColors } from '../theme/tokens';
export { light, dark };
type Theme = 'system' | 'light' | 'dark';
interface Context {
  config: Config | null;
  auth: AuthService | null;
  data: DataService | null;
  session: Session | null;
  loading: boolean;
  startupError: string;
  retry: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  theme: Theme;
  setTheme: (t: Theme) => Promise<void>;
  colors: ThemeColors;
  isDark: boolean;
  reducedMotion: boolean;
  notifications: boolean;
  setNotifications: (enabled: boolean) => Promise<void>;
  preferencesReady: boolean;
}
const AppContext = createContext<Context>(null!);
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [query] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 10000 }, mutations: { retry: false } },
      }),
  );
  useEffect(() => () => query.clear(), [query]);
  const [session, setSession] = useState<Session | null>(null);
  const current = useRef<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [startupError, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [theme, setThemeState] = useState<Theme>('light');
  const [notifications, setEnabled] = useState(false);
  const [preferencesReady, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const system = useColorScheme();
  useEffect(() => {
    try {
      Appearance.setColorScheme?.(theme === 'system' ? 'auto' : theme);
    } catch {
      /* Safe fallback in test/unsupported environments. */
    }
  }, [theme]);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (mounted) setReducedMotion(v);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReducedMotion);
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  const runtime = useMemo(() => {
    try {
      const config = readConfig();
      const auth: AuthService =
        config.mode === 'mock'
          ? new MockAuth(
              SecureStore,
              Crypto.randomUUID,
              (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
              __DEV__,
            )
          : new CognitoAuth(config, SecureStore);
      const expired = () => {
        const userId = current.current?.user.userId;
        current.current = null;
        setNotificationUser(null);
        setSession(null);
        query.clear();
        if (userId) void reconcileReminders(notificationAdapter, userId, [], false).catch(() => {});
        void auth.logout().catch(() => {});
      };
      const data: DataService =
        config.mode === 'mock'
          ? new LocalData(
              AsyncStorage,
              () => {
                if (!current.current) throw Error('Sign in to continue.');
                return current.current.user.userId;
              },
              Crypto.randomUUID,
            )
          : new CloudData(config.apiUrl, auth, expired);
      return { config, auth, data, error: '' };
    } catch (e) {
      return { config: null, auth: null, data: null, error: (e as Error).message };
    }
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    (async () => {
      if (runtime.error) throw Error(runtime.error);
      const s = await runtime.auth!.restore();
      if (active) {
        current.current = s;
        setNotificationUser(s?.user.userId ?? null);
        setSession(s);
      }
    })()
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [runtime, attempt]);
  useEffect(() => {
    let active = true;
    setReady(false);
    setEnabled(false);
    setThemeState('light');
    if (!session) {
      setReady(true);
      return;
    }
    AsyncStorage.getItem(`tasknote:prefs:${session.user.userId}`)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          const p = JSON.parse(raw);
          setThemeState(['light', 'dark', 'system'].includes(p.theme) ? p.theme : 'light');
          setEnabled(p.notifications === true);
        }
        setReady(true);
      })
      .catch((e) => {
        if (active) {
          setError('Preferences could not be read: ' + e.message);
          setReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [session?.user.userId]);
  async function prefs(t: Theme, n: boolean) {
    if (!session) return;
    await AsyncStorage.setItem(
      `tasknote:prefs:${session.user.userId}`,
      JSON.stringify({ theme: t, notifications: n }),
    );
  }
  async function login(email: string, password: string) {
    const s = await runtime.auth!.login(email, password);
    query.clear();
    current.current = s;
    setNotificationUser(s.user.userId);
    setSession(s);
  }
  async function logout() {
    const u = session?.user.userId;
    current.current = null;
    setNotificationUser(null);
    setSession(null);
    try {
      if (u) await reconcileReminders(notificationAdapter, u, [], false);
    } finally {
      try {
        await runtime.auth?.logout();
      } finally {
        current.current = null;
        setSession(null);
        query.clear();
        setError('');
      }
    }
  }
  async function setNotifications(enabled: boolean) {
    if (enabled && !(await requestPermission()))
      throw Error('Notifications are disabled. Allow them in Android Settings to use reminders.');
    await prefs(theme, enabled);
    setEnabled(enabled);
    if (!enabled && session)
      await reconcileReminders(notificationAdapter, session.user.userId, [], false);
  }
  const isDark = theme === 'dark' || (theme === 'system' && system === 'dark');
  return (
    <QueryClientProvider client={query}>
      <AppContext.Provider
        value={{
          ...runtime,
          session,
          loading,
          startupError,
          retry: () => setAttempt((x) => x + 1),
          login,
          logout,
          theme,
          setTheme: async (t) => {
            await prefs(t, notifications);
            setThemeState(t);
          },
          colors: isDark ? dark : light,
          isDark,
          reducedMotion,
          notifications,
          setNotifications,
          preferencesReady,
        }}
      >
        {children}
      </AppContext.Provider>
    </QueryClientProvider>
  );
}
export const useApp = () => useContext(AppContext);
