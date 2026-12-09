import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { LocalData, type Storage } from '../services/local-data';
import { MockAuth, type SecureStorage } from '../services/auth-core';
import { validateConfig } from '../services/config';
import { taskSchema, noteSchema, registerSchema } from '../services/validation';
import type { TaskInput } from '../types';
class MemoryStorage implements Storage, SecureStorage {
  values = new Map<string, string>();
  async getItem(k: string) {
    return this.values.get(k) ?? null;
  }
  async setItem(k: string, v: string) {
    this.values.set(k, v);
  }
  getItemAsync = this.getItem;
  setItemAsync = this.setItem;
  async deleteItemAsync(k: string) {
    this.values.delete(k);
  }
}
const hash = async (s: string) => createHash('sha256').update(s).digest('hex');
const input: TaskInput = {
  title: 'Homework',
  description: 'Chapter 2',
  status: 'PENDING',
  priority: 'MEDIUM',
};
test('release configuration guard rejects mock builds and missing cloud values', () => {
  const run = (values: Record<string, string>) =>
    spawnSync(process.execPath, ['scripts/check-release.mjs'], {
      env: { ...process.env, ...values },
      encoding: 'utf8',
      windowsHide: true,
    });
  assert.equal(run({ EXPO_PUBLIC_APP_MODE: 'mock' }).status, 1);
  assert.equal(run({ EXPO_PUBLIC_APP_MODE: 'cloud', EXPO_PUBLIC_API_URL: '' }).status, 1);
  assert.equal(
    run({
      EXPO_PUBLIC_APP_MODE: 'cloud',
      EXPO_PUBLIC_API_URL: 'https://example.invalid',
      EXPO_PUBLIC_AWS_REGION: 'us-east-1',
      EXPO_PUBLIC_COGNITO_USER_POOL_ID: 'us-east-1_testonly',
      EXPO_PUBLIC_COGNITO_CLIENT_ID: 'testclientonly12345',
    }).status,
    0,
  );
});
test('mock registration, email verification, login, secure restore, reset and logout', async () => {
  const s = new MemoryStorage();
  const auth = new MockAuth(s, randomUUID, hash, true);
  await auth.register('Alice', 'ALICE@example.test', 'Password1');
  await assert.rejects(auth.login('alice@example.test', 'Password1'), /Verify/);
  await assert.rejects(auth.verify('alice@example.test', '000000'));
  await auth.verify('alice@example.test', '123456');
  await assert.rejects(auth.login('alice@example.test', 'wrong'), /incorrect/);
  const session = await auth.login('alice@example.test', 'Password1');
  assert.equal(session.user.name, 'Alice');
  const restarted = new MockAuth(s, randomUUID, hash, true);
  assert.equal((await restarted.restore())?.user.userId, session.user.userId);
  await auth.forgot('alice@example.test');
  await auth.reset('alice@example.test', '123456', 'Changed2');
  await assert.rejects(auth.login('alice@example.test', 'Password1'));
  await auth.login('alice@example.test', 'Changed2');
  await auth.logout();
  assert.equal(await auth.restore(), null);
  assert.ok(!JSON.stringify([...s.values]).includes('Password1'));
  assert.throws(() => new MockAuth(s, randomUUID, hash, false));
});
test('tasks and notes persist across repository recreation; all mutations work', async () => {
  const s = new MemoryStorage();
  let repo = new LocalData(s, () => 'alice', randomUUID);
  const n = await repo.saveNote({
    title: 'Study',
    content: 'Read chapter',
    category: 'School',
    color: 'blue',
    isPinned: false,
  });
  let t = await repo.saveTask({ ...input, linkedNoteId: n.noteId });
  t = await repo.saveTask(
    { ...input, title: 'Edited', status: 'COMPLETED', linkedNoteId: n.noteId },
    t.taskId,
  );
  assert.ok(t.completedAt);
  repo = new LocalData(s, () => 'alice', randomUUID);
  assert.equal((await repo.task(t.taskId)).title, 'Edited');
  assert.equal((await repo.notes()).length, 1);
  await repo.saveNote(
    { title: 'Study', content: 'New', category: 'School', color: 'mint', isPinned: true },
    n.noteId,
  );
  assert.equal((await repo.note(n.noteId)).isPinned, true);
  await repo.link(t.taskId);
  assert.equal((await repo.task(t.taskId)).linkedNoteId, undefined);
  assert.equal((await repo.note(n.noteId)).content, 'New');
  await repo.link(t.taskId, n.noteId);
  await repo.deleteNote(n.noteId);
  assert.equal((await repo.task(t.taskId)).linkedNoteId, undefined);
  await repo.deleteTask(t.taskId);
  assert.equal((await repo.tasks()).length, 0);
});
test('note conversion retains source, edited fields and link', async () => {
  const s = new MemoryStorage();
  const repo = new LocalData(s, () => 'alice', randomUUID);
  const n = await repo.saveNote({
    title: 'Idea',
    content: 'Plan',
    category: 'Personal',
    color: 'sand',
    isPinned: false,
  });
  const task = await repo.convert(n.noteId, { ...input, title: n.title, description: n.content });
  assert.equal(task.title, n.title);
  assert.equal(task.linkedNoteId, n.noteId);
  assert.equal((await repo.notes()).length, 1);
});
test('persistent stores and linking isolate users', async () => {
  const s = new MemoryStorage();
  let user = 'alice';
  const repo = new LocalData(s, () => user, randomUUID);
  const n = await repo.saveNote({
    title: 'Secret',
    content: 'x',
    category: 'Personal',
    color: 'sand',
    isPinned: false,
  });
  const t = await repo.saveTask(input);
  user = 'bob';
  assert.equal((await repo.tasks()).length, 0);
  await assert.rejects(repo.task(t.taskId));
  await assert.rejects(repo.saveTask({ ...input, linkedNoteId: n.noteId }));
  await assert.rejects(repo.deleteNote(n.noteId));
  await assert.rejects(repo.convert(n.noteId, input));
  user = 'alice';
  assert.equal((await repo.tasks()).length, 1);
});
test('serialized local writes do not lose concurrent saves', async () => {
  const repo = new LocalData(new MemoryStorage(), () => 'a', randomUUID);
  await Promise.all(
    Array.from({ length: 12 }, (_, i) => repo.saveTask({ ...input, title: 'Task ' + i })),
  );
  assert.equal((await repo.tasks()).length, 12);
});
test('storage failures are reported, and the write queue recovers', async () => {
  const s = new MemoryStorage();
  const repo = new LocalData(s, () => 'a', randomUUID);
  const set = s.setItem;
  s.setItem = async () => {
    throw Error('Disk full');
  };
  await assert.rejects(repo.saveTask(input), /Disk full/);
  s.setItem = set;
  await repo.saveTask(input);
  assert.equal((await repo.tasks()).length, 1);
  s.values.set('tasknote:data:v1:a', 'broken json');
  await assert.rejects(repo.tasks());
});
test('form schemas reject invalid inputs and preserve independent notes', () => {
  assert.equal(taskSchema.safeParse({ ...input, title: ' ' }).success, false);
  assert.equal(taskSchema.safeParse({ ...input, dueDate: '2026-02-30' }).success, false);
  assert.equal(
    noteSchema.safeParse({
      title: 'Note',
      content: '',
      category: 'Personal',
      color: 'mint',
      isPinned: false,
    }).success,
    true,
  );
  assert.equal(
    registerSchema.safeParse({ name: 'Alice', email: 'invalid', password: 'weak' }).success,
    false,
  );
});
test('configuration fails closed in cloud/production; development alone defaults to mock', () => {
  assert.equal(validateConfig({}, true).mode, 'mock');
  assert.throws(() => validateConfig({}, false));
  assert.throws(() => validateConfig({ EXPO_PUBLIC_APP_MODE: 'mock' }, false));
  assert.throws(() => validateConfig({ EXPO_PUBLIC_APP_MODE: 'cloud' }, true));
  assert.throws(() => validateConfig({ EXPO_PUBLIC_APP_MODE: 'oops' }, true));
  const config = {
    EXPO_PUBLIC_APP_MODE: 'cloud',
    EXPO_PUBLIC_API_URL: 'https://example.invalid',
    EXPO_PUBLIC_AWS_REGION: 'us-east-1',
    EXPO_PUBLIC_COGNITO_USER_POOL_ID: 'us-east-1_testonly',
    EXPO_PUBLIC_COGNITO_CLIENT_ID: 'testclientonly12345',
  };
  assert.equal(validateConfig(config, false).mode, 'cloud');
  assert.throws(() =>
    validateConfig({ ...config, EXPO_PUBLIC_API_URL: 'http://example.invalid' }, false),
  );
});
