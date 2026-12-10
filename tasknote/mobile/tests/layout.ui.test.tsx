import { beforeEach, expect, test, jest } from '@jest/globals';
import { renderRouter, screen, fireEvent, waitFor } from 'expo-router/testing-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Dimensions, StyleSheet } from 'react-native';
import * as appHooks from '../hooks/use-app';
import { dark, light } from '../theme/tokens';
import { MockAuth } from '../services/auth-core';
import { localDate } from '../services/dates';

const routes = {
  create: require('../app/create').default,
  _layout: require('../app/_layout').default,
  '(auth)/_layout': require('../app/(auth)/_layout').default,
  '(auth)/index': require('../app/(auth)/index').default,
  '(auth)/login': require('../app/(auth)/login').default,
  '(auth)/register': require('../app/(auth)/register').default,
  '(auth)/verify': require('../app/(auth)/verify').default,
  '(auth)/forgot-password': require('../app/(auth)/forgot-password').default,
  '(tabs)/_layout': require('../app/(tabs)/_layout').default,
  '(tabs)/index': require('../app/(tabs)/index').default,
  '(tabs)/tasks': require('../app/(tabs)/tasks').default,
  '(tabs)/notes': require('../app/(tabs)/notes').default,
  '(tabs)/calendar': require('../app/(tabs)/calendar').default,
  profile: require('../app/profile').default,
  'task/_layout': require('../app/task/_layout').default,
  'task/new': require('../app/task/new').default,
  'task/[id]': require('../app/task/[id]').default,
  'task/edit/[id]': require('../app/task/edit/[id]').default,
  'note/_layout': require('../app/note/_layout').default,
  'note/new': require('../app/note/new').default,
  'note/[id]': require('../app/note/[id]').default,
  'note/edit/[id]': require('../app/note/edit/[id]').default,
};

type JsonNode = { type?: string; props?: Record<string, unknown>; children?: unknown[] };

function savePreview(path: string) {
  const allowed = [
    'style',
    'contentContainerStyle',
    'horizontal',
    'accessibilityRole',
    'accessibilityLabel',
    'accessibilityState',
    'testID',
    'tintColor',
    'name',
    'aria-hidden',
    'importantForAccessibility',
  ];
  require('node:fs').writeFileSync(
    path,
    JSON.stringify(screen.toJSON(), (key, value) => {
      if (key === 'type' && typeof value !== 'string') return 'View';
      if (key === 'props')
        return Object.fromEntries(
          allowed.filter((name) => value?.[name] !== undefined).map((name) => [name, value[name]]),
        );
      if (value && typeof value.__getValue === 'function') return value.__getValue();
      if (typeof value === 'function' || typeof value === 'symbol') return undefined;
      return value;
    }),
  );
}

function collectNodes(node: unknown, predicate: (n: JsonNode) => boolean, out: JsonNode[] = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const child of node) collectNodes(child, predicate, out);
    return out;
  }
  const n = node as JsonNode;
  if (predicate(n)) out.push(n);
  if (Array.isArray(n.children)) {
    for (const child of n.children) collectNodes(child, predicate, out);
  }
  return out;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
});

test.each([
  { name: 'small phone', width: 320, height: 640, fontScale: 1, darkMode: false },
  { name: 'landscape', width: 844, height: 390, fontScale: 1, darkMode: false },
  { name: 'large text in dark mode', width: 375, height: 812, fontScale: 2, darkMode: true },
])(
  'authentication forms stay scrollable and accessible on $name',
  async ({ width, height, fontScale, darkMode }) => {
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const originalUseApp = appHooks.useApp;
    const colors = darkMode ? dark : light;
    const app = jest.spyOn(appHooks, 'useApp').mockImplementation(() => ({
      ...originalUseApp(),
      colors,
      isDark: darkMode,
      reducedMotion: true,
    }));
    Dimensions.set({
      window: { width, height, scale: 1, fontScale },
      screen: { width, height, scale: 1, fontScale },
    });
    try {
      for (const page of [
        { path: '/login', title: 'Welcome back.', action: 'Sign in' },
        { path: '/register', title: 'Create your account.', action: 'Create account' },
        { path: '/verify', title: 'Check your inbox', action: 'Verify email' },
      ]) {
        await renderRouter(routes, { initialUrl: page.path });
        await screen.findByRole('header', { name: page.title });
        const scroll = screen.getByTestId('auth-scroll');
        expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
        expect(scroll.props.scrollEnabled).not.toBe(false);
        const card = StyleSheet.flatten(screen.getByTestId('auth-card').props.style);
        expect(card.backgroundColor).toBe(colors.bg);
        expect(
          StyleSheet.flatten(screen.getByTestId('auth-screen').props.style).backgroundColor,
        ).toBe(colors.bg);
        expect(StyleSheet.flatten(scroll.props.style).backgroundColor).toBe(colors.bg);
        expect(
          StyleSheet.flatten(screen.getByTestId('auth-hero').props.style).backgroundColor,
        ).toBe(colors.authHeader);
        expect(card.height).toBeUndefined();
        expect(card.overflow).not.toBe('hidden');
        expect(StyleSheet.flatten(screen.getByLabelText('Email address').props.style).color).toBe(
          colors.text,
        );
        expect(
          StyleSheet.flatten(screen.getByRole('button', { name: page.action }).props.style)
            .minHeight,
        ).toBeGreaterThanOrEqual(48);
        if (process.env.TASKNOTE_PREVIEW === '1' && width === 320) {
          savePreview(`../../.preview/auth-${page.path.slice(1)}-tree.json`);
        }
      }
    } finally {
      app.mockRestore();
      Dimensions.set({ window: originalWindow, screen: originalScreen });
    }
  },
);

test('calendar keeps seven aligned columns and allows selecting Sunday across months', async () => {
  const auth = new MockAuth(
    SecureStore,
    Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
    true,
  );
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await auth.login('alex@example.test', 'Password1');
  await renderRouter(routes, { initialUrl: '/calendar' });
  await screen.findByText('Upcoming deadlines');

  for (const label of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) {
    expect(screen.getByText(label)).toBeTruthy();
  }
  const now = new Date();
  for (const offset of [0, 1]) {
    if (offset) await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    for (const row of screen.getAllByTestId(/^calendar-week-/)) {
      expect(row.children).toHaveLength(7);
    }
    const first = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
    const sunday = new Date(first);
    sunday.setDate(1 + ((7 - first.getDay()) % 7));
    const date = localDate(sunday);
    await fireEvent.press(screen.getByRole('button', { name: date }));
    expect(screen.getByRole('button', { name: date }).props.accessibilityState.selected).toBe(true);
    expect(
      screen.getByText(
        sunday.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'long',
          day: 'numeric',
        }),
      ),
    ).toBeTruthy();
  }
});

test('Tasks screen heading is visible and horizontal filter ScrollView cannot stretch vertically', async () => {
  const auth = new MockAuth(
    SecureStore,
    Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
    true,
  );
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await auth.login('alex@example.test', 'Password1');

  await renderRouter(routes, { initialUrl: '/tasks' });

  // Editorial heading and compact filter chips must all be mounted and accessible
  expect((await screen.findAllByText('Tasks')).length).toBeGreaterThan(0);
  expect(screen.getByLabelText('Search tasks')).toBeTruthy();
  for (const label of ['All', 'Today', 'Upcoming', 'Overdue', 'Completed']) {
    expect(screen.getByRole('button', { name: label })).toBeTruthy();
  }

  // Inspect actual rendered RCTScrollView nodes in the tree
  const tree = screen.toJSON();
  const scrollViews = collectNodes(tree, (n) => n.type === 'RCTScrollView');
  const horizontalScrollViews = scrollViews.filter((sv) => sv.props?.horizontal === true);
  expect(horizontalScrollViews.length).toBeGreaterThan(0);

  for (const sv of horizontalScrollViews) {
    const flatStyle = StyleSheet.flatten(sv.props?.style as never);
    expect(flatStyle?.flexGrow).toBe(0);
    expect(flatStyle?.flexShrink).toBe(0);
  }

  // Verify vertical Screen ScrollView content container does not set flexGrow: 1
  const verticalScrollViews = scrollViews.filter((sv) => !sv.props?.horizontal);
  expect(verticalScrollViews.length).toBeGreaterThan(0);
  for (const sv of verticalScrollViews) {
    const firstChild = sv.children?.[0] as JsonNode | undefined;
    const flatContent = StyleSheet.flatten(firstChild?.props?.style as never);
    expect(flatContent?.flexGrow).not.toBe(1);
  }
});

test('Home scrollable full-month calendar strip overrides flexGrow and renders end-of-month dates', async () => {
  const auth = new MockAuth(
    SecureStore,
    Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
    true,
  );
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await auth.login('alex@example.test', 'Password1');

  await renderRouter(routes, { initialUrl: '/' });
  expect(await screen.findByText('Hello, Alex.')).toBeTruthy();
  if (process.env.TASKNOTE_PREVIEW === '1') {
    savePreview('../../.preview/tasknote-light-tree.json');
  }

  expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
    'Home',
    'Tasks',
    'Notes',
    'Calendar',
  ]);
  expect(screen.queryByRole('tab', { name: 'Profile' })).toBeNull();
  expect(screen.getByLabelText('Open profile')).toBeTruthy();
  const rail = screen.getByLabelText('Swipe to select a date');
  const dates = screen
    .getAllByRole('button')
    .filter((button) => typeof button.props.accessibilityState?.selected === 'boolean');
  const width = rail.props.snapToInterval;
  await fireEvent.scroll(rail, {
    nativeEvent: {
      contentOffset: { x: width * 4, y: 0 },
      layoutMeasurement: { width: 343, height: 82 },
      contentSize: { width: 2400, height: 82 },
    },
  });
  await waitFor(() => expect(dates[4].props.accessibilityState.selected).toBe(true));
  expect(screen.getByLabelText('Return to today')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Create task or note' }));
  expect(await screen.findByRole('button', { name: 'Add task' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add note' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Add note' }));
  await screen.findByLabelText('Note title');
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Create task or note' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Add task' }));
  await screen.findByLabelText('Task title');
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Open profile' }));
  expect(await screen.findByText('Account, appearance, and preferences.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'dark' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Hello, Alex.');
  if (process.env.TASKNOTE_PREVIEW === '1') {
    savePreview('../../.preview/tasknote-dark-tree.json');
  }

  const tree = screen.toJSON();
  const scrollViews = collectNodes(tree, (n) => n.type === 'RCTScrollView');
  const horizontalScrollViews = scrollViews.filter((sv) => sv.props?.horizontal === true);
  expect(horizontalScrollViews.length).toBeGreaterThan(0);
  for (const sv of horizontalScrollViews) {
    const flatStyle = StyleSheet.flatten(sv.props?.style as never);
    expect(flatStyle?.flexGrow).toBe(0);
    expect(flatStyle?.flexShrink).toBe(0);
  }
});
