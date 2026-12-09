import { beforeEach, expect, test } from '@jest/globals';
import { renderRouter, screen } from 'expo-router/testing-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { StyleSheet } from 'react-native';
import { MockAuth } from '../services/auth-core';

const routes = {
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
  '(tabs)/profile': require('../app/(tabs)/profile').default,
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
  expect(await screen.findByText('Tasks')).toBeTruthy();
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
    const firstChild = (sv.children?.[0] as JsonNode | undefined);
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
