import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CognitoAuth, SessionExpired } from '../services/cloud-auth';
import { CloudData } from '../services/cloud-data';
import type { Config } from '../services/config';
import type { AuthService, TaskInput } from '../types';
const config: Config = {
  mode: 'cloud',
  apiUrl: 'https://example.invalid',
  region: 'us-east-1',
  poolId: 'us-east-1_testonly',
  clientId: 'testclientonly12345',
};
function secure() {
  const m = new Map<string, string>();
  return {
    async getItemAsync(k: string) {
      return m.get(k) ?? null;
    },
    async setItemAsync(k: string, v: string) {
      m.set(k, v);
    },
    async deleteItemAsync(k: string) {
      m.delete(k);
    },
  };
}
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
test('Cognito public-client flows, secure sessions, token refresh and expiry with mocked HTTP', async () => {
  const original = global.fetch;
  const calls: { target: string; body: any }[] = [];
  let expires = 3600;
  let refreshFails = false;
  global.fetch = async (_url, init) => {
    const target = (init!.headers as Record<string, string>)['x-amz-target'].split('.').pop()!;
    const body = JSON.parse(String(init?.body));
    calls.push({ target, body });
    if (target === 'InitiateAuth') {
      if (refreshFails) return json({ __type: 'NotAuthorizedException', message: 'Expired' }, 400);
      return json({
        AuthenticationResult: {
          AccessToken: body.AuthFlow === 'REFRESH_TOKEN_AUTH' ? 'refreshed-access' : 'access-only',
          RefreshToken: 'refresh',
          ExpiresIn: expires,
        },
      });
    }
    if (target === 'GetUser')
      return json({
        UserAttributes: [
          { Name: 'sub', Value: 'cloud-user' },
          { Name: 'name', Value: 'Alice' },
          { Name: 'email', Value: 'alice@example.test' },
        ],
      });
    return json({});
  };
  try {
    const storage = secure();
    const auth = new CognitoAuth(config, storage);
    await auth.register('Alice', 'alice@example.test', 'Password1');
    await auth.resend('ALICE@example.test');
    assert.ok(calls.some((c) => c.target === 'ResendConfirmationCode' &&
      c.body.ClientId === config.clientId && c.body.Username === 'alice@example.test'));
    await auth.verify('alice@example.test', '123456');
    await auth.forgot('alice@example.test');
    await auth.reset('alice@example.test', '123456', 'Newpass2');
    const s = await auth.login('alice@example.test', 'Password1');
    assert.equal(s.user.userId, 'cloud-user');
    assert.equal(await auth.token(), 'access-only');
    assert.equal((await new CognitoAuth(config, storage).restore())?.user.name, 'Alice');
    expires = 0;
    await auth.login('alice@example.test', 'Password1');
    assert.equal(await auth.token(), 'refreshed-access');
    assert.ok(calls.some((c) => c.body.AuthFlow === 'REFRESH_TOKEN_AUTH'));
    refreshFails = true;
    await assert.rejects(auth.token(), SessionExpired);
    assert.equal(await storage.getItemAsync('tasknote.cloud.session'), null);
    assert.ok(calls.some((c) => c.target === 'ConfirmForgotPassword'));
    refreshFails = false;
    await auth.login('alice@example.test', 'Password1');
    const normalFetch = global.fetch;
    let finish!: (response: Response) => void;
    global.fetch = async (url, init) =>
      JSON.parse(String(init?.body)).AuthFlow === 'REFRESH_TOKEN_AUTH'
        ? new Promise<Response>((resolve) => {
            finish = resolve;
          })
        : normalFetch(url, init);
    const pending = auth.token();
    await auth.logout();
    finish(json({ AuthenticationResult: { AccessToken: 'late-token', ExpiresIn: 3600 } }));
    await assert.rejects(pending, SessionExpired);
    assert.equal(await storage.getItemAsync('tasknote.cloud.session'), null);
  } finally {
    global.fetch = original;
  }
});
test('cloud adapter sends access-token Authorization, follows all pages and clears optional fields', async () => {
  const original = global.fetch;
  const calls: any[] = [];
  let pages = 0;
  let expired = false;
  const auth = { token: async () => 'access-token' } as AuthService;
  const data = new CloudData(config.apiUrl, auth, () => {
    expired = true;
  });
  global.fetch = async (url, init) => {
    calls.push({ url: String(url), ...init });
    if (init?.method === 'GET')
      return json({
        data: {
          items: [{ taskId: String(++pages) }],
          nextCursor: pages === 1 ? 'cursor with spaces' : undefined,
        },
      });
    return json({ data: { taskId: 'saved' } });
  };
  try {
    const all = await data.tasks();
    assert.equal(all.length, 2);
    assert.ok(calls[1].url.includes('cursor%20with%20spaces'));
    assert.equal(calls[0].headers.Authorization, 'Bearer access-token');
    const input: TaskInput = { title: 'x', description: '', priority: 'LOW', status: 'PENDING' };
    await data.saveTask(input, 'id');
    const body = JSON.parse(calls.at(-1).body);
    assert.equal(body.linkedNoteId, null);
    assert.equal(body.dueDate, null);
    global.fetch = async () => json({ error: { message: 'Sign in' } }, 401);
    await assert.rejects(data.tasks(), SessionExpired);
    assert.equal(expired, true);
  } finally {
    global.fetch = original;
  }
});
test('cloud network errors propagate without local fallback', async () => {
  const original = global.fetch;
  global.fetch = async () => {
    throw Error('Offline');
  };
  try {
    const data = new CloudData(
      config.apiUrl,
      { token: async () => 'token' } as AuthService,
      () => {},
    );
    await assert.rejects(data.tasks(), /Offline/);
  } finally {
    global.fetch = original;
  }
});
