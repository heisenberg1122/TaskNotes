import { beforeEach, expect, test, jest } from '@jest/globals';
import { renderRouter, screen, fireEvent, waitFor, testRouter } from 'expo-router/testing-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { MockAuth } from '../services/auth-core';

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
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
});
test('a signed-out task deep link redirects to authentication', async () => {
  await renderRouter(routes, { initialUrl: '/task/00000000-0000-4000-8000-000000000001' });
  expect(await screen.findByText('Welcome back.')).toBeTruthy();
  expect(screen.queryByText('Task unavailable')).toBeNull();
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
  await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
  await fireEvent.changeText(await screen.findByLabelText('Task title'), 'Read chapter two');
  await fireEvent.changeText(screen.getByLabelText('Description'), 'Make a short summary');
  await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
  await screen.findByText('Read chapter two');
  await fireEvent.press(await screen.findByRole('button', { name: 'Mark completed' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Reopen task' })).toBeTruthy());
});
test('rendered login validates missing fields', async () => {
  await renderRouter(routes, { initialUrl: '/login' });
  await screen.findByText('Welcome back.');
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
  await fireEvent.press(await screen.findByRole('button', { name: 'Pin note' }));
  await screen.findByRole('button', { name: 'Unpin note' });
  await fireEvent.press(screen.getByRole('button', { name: 'Convert to task' }));
  expect((await screen.findByLabelText('Task title')).props.value).toBe('Reading plan');
  expect(screen.getByLabelText('Description').props.value).toBe('Start with chapter three');
  await fireEvent.changeText(screen.getByLabelText('Task title'), 'Read chapter three');
  await fireEvent.press(screen.getByRole('button', { name: 'Create task' }));
  await screen.findByText('Read chapter three');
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
  await waitFor(async () =>
    expect(
      await AsyncStorage.getItem(`tasknote:prefs:${(await auth.restore())!.user.userId}`),
    ).toContain('"theme":"dark"'),
  );
});
