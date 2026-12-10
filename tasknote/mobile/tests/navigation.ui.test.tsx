import { afterEach, beforeEach, expect, test, jest } from '@jest/globals';
import { renderRouter, screen, fireEvent, waitFor, testRouter, act } from 'expo-router/testing-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { MockAuth } from '../services/auth-core';
import { LocalData } from '../services/local-data';
import { StyleSheet } from 'react-native';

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
beforeEach(async () => {
  jest.useRealTimers();
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
});
afterEach(() => { jest.useRealTimers(); });

test('completion toast stays above navigation and completed tasks remain accessible from Home and Tasks', async () => {
  const auth = new MockAuth(SecureStore, Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s), true);
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  const session = await auth.login('alex@example.test', 'Password1');
  const data = new LocalData(AsyncStorage, () => session.user.userId, Crypto.randomUUID);
  await data.saveTask({ title: 'Review notes', description: '', status: 'PENDING', priority: 'MEDIUM' });
  await data.saveTask({ title: 'Finish homework', description: '', status: 'COMPLETED', priority: 'MEDIUM' });
  await renderRouter(routes, { initialUrl: '/tasks' });
  await fireEvent.changeText(await screen.findByLabelText('Search tasks'), 'unrelated');
  await fireEvent.press(screen.getByRole('button', { name: 'Completed' }));
  await screen.findByRole('button', { name: 'Open task Finish homework' });
  await testRouter.navigate('/');
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Complete Review notes' }));
  const toast = await screen.findByTestId('task-undo-toast');
  expect(StyleSheet.flatten(toast.props.style).bottom).toBe(12);
  await fireEvent.press(screen.getByRole('button', { name: 'View completed tasks' }));
  await screen.findByRole('button', { name: 'Open task Review notes' });
  expect(screen.getByRole('button', { name: 'Completed' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Open task Review notes' }));
  await screen.findByRole('button', { name: 'Reopen task' });
});
test('a signed-out task deep link redirects to authentication', async () => {
  await renderRouter(routes, { initialUrl: '/task/00000000-0000-4000-8000-000000000001' });
  expect(await screen.findByText('Welcome back.')).toBeTruthy();
  expect(screen.queryByText('Task unavailable')).toBeNull();
});
test.each([
  { tab: 'Tasks', label: 'New task', field: 'Task title', save: 'Create task', record: 'task' },
  { tab: 'Notes', label: 'New note', field: 'Note title', save: 'Save note', record: 'note' },
])('bottom add on $tab opens its form directly and returns after cancel or save', async ({ tab, label, field, save, record }) => {
  const auth = new MockAuth(SecureStore, Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s), true);
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await auth.login('alex@example.test', 'Password1');
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(await screen.findByRole('tab', { name: tab }));
  // Only the bottom bar exposes this action; the header has no duplicate add button.
  expect(screen.getAllByRole('button', { name: label })).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Create task or note' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  await screen.findByLabelText(field);
  expect(screen.queryByText('Make something happen')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(screen.getByRole('tab', { name: tab }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: label }));
  await fireEvent.changeText(await screen.findByLabelText(field), 'Created from bottom bar');
  await fireEvent.press(screen.getByRole('button', { name: save }));
  await screen.findByRole('button', { name: `Open ${record} Created from bottom bar` });
  expect(screen.getByRole('tab', { name: tab }).props.accessibilityState.selected).toBe(true);
});

test('rendered registration, verification, login and task creation/status flow', async () => {
  await renderRouter(routes, { initialUrl: '/register' });
  await fireEvent.changeText(screen.getByLabelText('Your name'), 'Alice Example');
  await fireEvent.changeText(screen.getByLabelText('Email address'), 'alice@example.test');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'Password1');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  const code = await screen.findByLabelText('Verification code');
  await fireEvent.changeText(code, '123456');
  await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
  await screen.findByText('Welcome back.');
  await fireEvent.changeText(screen.getByLabelText('Email address'), 'alice@example.test');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'Password1');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByText('Hello, Alice.');
  expect(screen.queryByRole('button', { name: 'Create task' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Create task or note' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Add task' }));
  await fireEvent.changeText(await screen.findByLabelText('Task title'), 'Read chapter two');
  await fireEvent.changeText(screen.getByLabelText('Description'), 'Make a short summary');
  await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
  await screen.findByRole('button', { name: 'Open task Read chapter two' });
  expect(screen.queryByRole('button', { name: 'Edit task' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Open task Read chapter two' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Mark completed' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Reopen task' })).toBeTruthy());
});
test('rendered login validates missing fields', async () => {
  await renderRouter(routes, { initialUrl: '/login' });
  await screen.findByText('Welcome back.');
  expect(screen.queryByRole('button', { name: 'Verify email' })).toBeNull();
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Enter your password.')).toBeTruthy();
  expect(screen.getByText('Enter a valid email.')).toBeTruthy();
});
test('restored session can create/pin a note, edit a conversion draft and open all tabs', async () => {
  const auth = new MockAuth(
    SecureStore,
    Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s),
    true,
  );
  await auth.register('Sam Student', 'sam@example.test', 'Password1');
  await auth.verify('sam@example.test', '123456');
  await auth.login('sam@example.test', 'Password1');
  await renderRouter(routes, { initialUrl: '/note/new' });
  await fireEvent.changeText(await screen.findByLabelText('Note title'), 'Reading plan');
  await fireEvent.changeText(screen.getByLabelText('Your note'), 'Start with chapter three');
  await fireEvent.press(screen.getByRole('button', { name: 'Save note' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Open note Reading plan' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Pin note' }));
  await screen.findByRole('button', { name: 'Unpin note' });
  await fireEvent.press(screen.getByRole('button', { name: 'Convert to task' }));
  expect((await screen.findByLabelText('Task title')).props.value).toBe('Reading plan');
  expect(screen.getByLabelText('Description').props.value).toBe('Start with chapter three');
  await fireEvent.changeText(screen.getByLabelText('Task title'), 'Read chapter three');
  await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Open task Read chapter three' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove link' }));
  await screen.findByText('No note linked.');
  await testRouter.navigate('/notes');
  await screen.findByText('Reading plan');
  await testRouter.navigate('/tasks');
  await screen.findByText('Read chapter three');
  await testRouter.navigate('/calendar');
  await screen.findAllByText('Calendar');
  await testRouter.navigate('/profile');
  await screen.findByText('Sam Student');
  await fireEvent.press(screen.getByRole('button', { name: 'dark' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'dark' }).props.accessibilityState.selected).toBe(true),
  );
  expect(await AsyncStorage.getItem(`tasknote:prefs:${(await auth.restore())!.user.userId}`))
    .toContain('"theme":"dark"');
});

test('unverified sign-in opens verification; resending can recover from failure and code entry can retry', async () => {
  const auth = new MockAuth(SecureStore, Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s), true);
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  const resend = jest.spyOn(MockAuth.prototype, 'resend').mockRejectedValueOnce(new Error('Connection lost. Try again.'));
  try {
    await renderRouter(routes, { initialUrl: '/login' });
    await fireEvent.changeText(await screen.findByLabelText('Email address'), 'alex@example.test');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'Password1');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Check your inbox');
    expect(screen.getByLabelText('Email address').props.value).toBe('alex@example.test');
    await fireEvent.press(screen.getByRole('button', { name: 'Resend code' }));
    await screen.findByText('Connection lost. Try again.');
    await fireEvent.press(screen.getByRole('button', { name: 'Resend code' }));
    await screen.findByText('Development code is ready: 123456. No email is sent in local mode.');
    expect(screen.getByRole('button', { name: /^Resend code in/ }).props.accessibilityState.disabled).toBe(true);
    expect(resend).toHaveBeenCalledTimes(2);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), '000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    await screen.findByText('Development verification code is 123456.');
    await fireEvent.changeText(screen.getByLabelText('Verification code'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    await screen.findByText('Email verified. You can now sign in.');
    expect(screen.getByLabelText('Email address').props.value).toBe('alex@example.test');
  } finally { resend.mockRestore(); }
});

test('password recovery preserves email, resends after cooldown, and returns to sign-in after reset', async () => {
  const auth = new MockAuth(SecureStore, Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s), true);
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await renderRouter(routes, { initialUrl: '/login' });
  await fireEvent.changeText(await screen.findByLabelText('Email address'), 'alex@example.test');
  await fireEvent.press(screen.getByRole('button', { name: 'Forgot password?' }));
  await screen.findByText('We will send a password reset code to your email address.');
  expect((await screen.findByLabelText('Email address')).props.value).toBe('alex@example.test');
  await fireEvent.press(screen.getByRole('button', { name: 'Send reset code' }));
  await screen.findByLabelText('Reset code');
  expect(screen.getByRole('button', { name: /^Resend code in/ }).props.accessibilityState.disabled).toBe(true);
  await act(async () => { jest.advanceTimersByTime(31000); });
  await fireEvent.press(await screen.findByRole('button', { name: 'Resend reset code' }));
  await screen.findByText('Development reset code is ready: 123456.');
  await fireEvent.changeText(screen.getByLabelText('Reset code'), '123456');
  await fireEvent.changeText(screen.getByLabelText('New password'), 'Changed2');
  await fireEvent.press(screen.getByRole('button', { name: 'Reset password' }));
  await screen.findByText('Password updated. Sign in with your new password.');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'Changed2');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByText('Hello, Alex.');
});

test('failed task save preserves the draft; retry returns to an unfiltered list and details open only on tap', async () => {
  const auth = new MockAuth(SecureStore, Crypto.randomUUID,
    (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s), true);
  await auth.register('Alex Rivera', 'alex@example.test', 'Password1');
  await auth.verify('alex@example.test', '123456');
  await auth.login('alex@example.test', 'Password1');
  await renderRouter(routes, { initialUrl: '/tasks' });
  await fireEvent.press(await screen.findByRole('button', { name: 'Completed' }));
  await fireEvent.changeText(screen.getByLabelText('Search tasks'), 'unrelated');
  await fireEvent.press(screen.getByRole('button', { name: 'New task' }));
  await fireEvent.changeText(await screen.findByLabelText('Task title'), 'Prepare presentation');
  const save = jest.spyOn(LocalData.prototype, 'saveTask').mockRejectedValueOnce(new Error('Could not save. Try again.'));
  try {
    await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
    await screen.findByText('Could not save. Try again.');
    expect(screen.getByLabelText('Task title').props.value).toBe('Prepare presentation');
    await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
    await screen.findByRole('button', { name: 'Open task Prepare presentation' });
    expect(screen.getByLabelText('Search tasks').props.value).toBe('');
    expect(screen.getByRole('button', { name: 'All' }).props.accessibilityState.selected).toBe(true);
    expect(screen.queryByRole('button', { name: 'Edit task' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Open task Prepare presentation' }));
    await screen.findByRole('button', { name: 'Edit task' });
  } finally { save.mockRestore(); }
});
