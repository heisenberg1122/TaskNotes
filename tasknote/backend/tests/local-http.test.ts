import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
test('localhost harness serves authenticated mock CRUD over real HTTP', async () => {
  const child = spawn(process.execPath, ['--import', 'tsx', 'local.ts'], {
    env: { ...process.env, NODE_ENV: 'development', LOCAL_PORT: '0' },
    windowsHide: true,
  });
  try {
    const url = await new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Local harness startup timed out.')), 10000);
      child.once('error', (e) => {
        clearTimeout(timeout);
        reject(e);
      });
      child.once('exit', (code) => {
        clearTimeout(timeout);
        reject(Error('Harness exited: ' + code));
      });
      child.stdout.on('data', (chunk) => {
        const match = String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) {
          clearTimeout(timeout);
          resolve(match[0]);
        }
      });
    });
    assert.equal((await fetch(url + '/tasks')).status, 401);
    const created = await fetch(url + '/tasks', {
      method: 'POST',
      headers: { 'x-local-user': 'http-alice', 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'HTTP smoke test' }),
    });
    assert.equal(created.status, 201);
    const record = (await created.json()) as any;
    const own = (await (
      await fetch(url + '/tasks', { headers: { 'x-local-user': 'http-alice' } })
    ).json()) as any;
    const other = (await (
      await fetch(url + '/tasks', { headers: { 'x-local-user': 'http-bob' } })
    ).json()) as any;
    assert.equal(own.data.items[0].taskId, record.data.taskId);
    assert.equal(other.data.items.length, 0);
    assert.equal(
      (
        await fetch(url + '/tasks/' + record.data.taskId, {
          method: 'DELETE',
          headers: { 'x-local-user': 'http-alice' },
        })
      ).status,
      200,
    );
  } finally {
    child.kill();
  }
});
