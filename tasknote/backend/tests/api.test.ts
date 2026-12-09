import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { APIGatewayProxyEventV2WithJWTAuthorizer as Event } from 'aws-lambda';
import { MemoryRepository } from '../repositories/memory';
import { TaskNoteService } from '../services/tasknote';
import { createHandler } from '../handlers/router';
const repo = new MemoryRepository();
const service = new TaskNoteService(repo);
const handler = createHandler(service);
async function call(
  method: string,
  path: string,
  body?: unknown,
  user = 'alice',
  query?: Record<string, string>,
) {
  const e = {
    version: '2.0',
    rawPath: path,
    isBase64Encoded: false,
    body: body === undefined ? undefined : JSON.stringify(body),
    queryStringParameters: query,
    requestContext: {
      requestId: 'test',
      http: { method },
      authorizer: { jwt: { claims: { sub: user }, scopes: [] } },
    },
  } as unknown as Event;
  const r = await handler(e);
  return { status: r.statusCode, ...JSON.parse(r.body!) };
}
test('verified JWT sub is required; supplied user identity cannot override ownership', async () => {
  assert.equal((await call('GET', '/tasks', undefined, '')).status, 401);
  const r = await call('POST', '/tasks', { title: 'No', userId: 'bob' });
  assert.equal(r.status, 400);
  assert.equal((await call('GET', '/tasks', undefined, 'alice', { userId: 'bob' })).status, 400);
});
test('task CRUD, completion timestamps and nullable optional fields', async () => {
  let r = await call('POST', '/tasks', { title: 'Read chapter', dueDate: '2027-02-02' });
  assert.equal(r.status, 201);
  const id = r.data.taskId;
  assert.match(id, /^[0-9a-f-]{36}$/);
  assert.equal(r.data.userId, 'alice');
  assert.equal((await call('GET', `/tasks/${id}`)).status, 200);
  r = await call('PATCH', `/tasks/${id}`, { description: 'Take notes', priority: 'HIGH' });
  assert.equal(r.data.status, 'PENDING');
  assert.equal(r.data.dueDate, '2027-02-02');
  r = await call('PATCH', `/tasks/${id}/status`, { status: 'COMPLETED' });
  assert.ok(r.data.completedAt);
  r = await call('PATCH', `/tasks/${id}/status`, { status: 'IN_PROGRESS' });
  assert.equal(r.data.completedAt, undefined);
  r = await call('PATCH', `/tasks/${id}`, { dueDate: null });
  assert.equal(r.data.dueDate, undefined);
  assert.equal((await call('DELETE', `/tasks/${id}`)).status, 200);
  assert.equal((await call('GET', `/tasks/${id}`)).status, 404);
});
test('note CRUD preserves omitted pin/color fields', async () => {
  let r = await call('POST', '/notes', { title: 'Ideas', isPinned: true, color: 'mint' });
  const id = r.data.noteId;
  assert.equal(r.status, 201);
  r = await call('PATCH', `/notes/${id}`, { content: 'Build a robot' });
  assert.equal(r.data.isPinned, true);
  assert.equal(r.data.color, 'mint');
  assert.equal((await call('GET', `/notes/${id}`)).data.content, 'Build a robot');
  await call('DELETE', `/notes/${id}`);
  assert.equal((await call('GET', `/notes/${id}`)).status, 404);
});
test('note conversion defaults to note content and accepts edited fields', async () => {
  const note = (await call('POST', '/notes', { title: 'Research', content: 'Read three papers' }))
    .data;
  let r = await call('POST', `/notes/${note.noteId}/convert-to-task`, {});
  assert.equal(r.status, 201);
  assert.equal(r.data.title, note.title);
  assert.equal(r.data.description, note.content);
  assert.equal(r.data.linkedNoteId, note.noteId);
  r = await call('POST', `/notes/${note.noteId}/convert-to-task`, {
    title: 'Edited task',
    priority: 'HIGH',
  });
  assert.equal(r.data.title, 'Edited task');
  assert.equal(r.data.description, note.content);
  assert.equal((await call('GET', `/notes/${note.noteId}`)).status, 200);
});
test('link and unlink keep the original records; deletion leaves task accessible', async () => {
  const n = (await call('POST', '/notes', { title: 'Independent' })).data;
  const t = (await call('POST', '/tasks', { title: 'Linked' })).data;
  let r = await call('PATCH', `/tasks/${t.taskId}/link-note`, { linkedNoteId: n.noteId });
  assert.equal(r.data.linkedNoteId, n.noteId);
  r = await call('DELETE', `/tasks/${t.taskId}/link-note`);
  assert.equal(r.data.linkedNoteId, undefined);
  assert.equal((await call('GET', `/notes/${n.noteId}`)).status, 200);
  await call('PATCH', `/tasks/${t.taskId}/link-note`, { linkedNoteId: n.noteId });
  await call('DELETE', `/notes/${n.noteId}`);
  assert.equal((await call('GET', `/tasks/${t.taskId}`)).status, 200);
  assert.equal(
    (await call('PATCH', `/tasks/${t.taskId}/status`, { status: 'COMPLETED' })).status,
    200,
  );
});
test('cross-user reads, updates, deletions, conversions and links fail', async () => {
  const n = (await call('POST', '/notes', { title: 'Private' }, 'bob')).data;
  const t = (await call('POST', '/tasks', { title: 'Private' }, 'bob')).data;
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    assert.equal(
      (await call(method, `/tasks/${t.taskId}`, method === 'PATCH' ? { title: 'x' } : undefined))
        .status,
      404,
    );
    assert.equal(
      (await call(method, `/notes/${n.noteId}`, method === 'PATCH' ? { title: 'x' } : undefined))
        .status,
      404,
    );
  }
  assert.equal((await call('POST', `/notes/${n.noteId}/convert-to-task`, {})).status, 404);
  assert.equal(
    (await call('POST', '/tasks', { title: 'Link', linkedNoteId: n.noteId })).status,
    404,
  );
  const own = (await call('POST', '/tasks', { title: 'Mine' })).data;
  assert.equal(
    (await call('PATCH', `/tasks/${own.taskId}/link-note`, { linkedNoteId: n.noteId })).status,
    404,
  );
  assert.ok(!(await call('GET', '/tasks')).data.items.some((x: any) => x.userId === 'bob'));
});
test('validation rejects invalid dates, status, unknown fields and identifiers', async () => {
  for (const input of [
    { title: '' },
    { title: 'x', dueDate: '2026-02-30' },
    { title: 'x', status: 'DONE' },
    { title: 'x', reminderAt: 'tomorrow' },
    { title: 'x', taskId: 'injected' },
  ])
    assert.equal((await call('POST', '/tasks', input)).status, 400);
  assert.equal((await call('GET', '/tasks/not-a-uuid')).status, 400);
  assert.equal((await call('POST', '/notes', { title: 'x', color: 'arbitrary' })).status, 400);
  assert.equal((await call('GET', '/unknown')).status, 404);
});
test('pagination has stable page boundaries and rejects a cursor from another user', async () => {
  for (let i = 0; i < 5; i++) await call('POST', '/tasks', { title: 'Page ' + i }, 'pages');
  const first = await call('GET', '/tasks', undefined, 'pages', { limit: '2' });
  const second = await call('GET', '/tasks', undefined, 'pages', {
    limit: '2',
    cursor: first.data.nextCursor,
  });
  assert.equal(first.data.items.length, 2);
  assert.equal(second.data.items.length, 2);
  assert.ok(
    !first.data.items.some((a: any) => second.data.items.some((b: any) => a.taskId === b.taskId)),
  );
  assert.equal(
    (await call('GET', '/tasks', undefined, 'alice', { cursor: first.data.nextCursor })).status,
    400,
  );
  assert.equal((await call('GET', '/tasks', undefined, 'alice', { limit: '0' })).status, 400);
});
test('malformed JSON and oversized input return safe errors', async () => {
  const base = {
    rawPath: '/tasks',
    body: '{',
    requestContext: {
      requestId: 'safe',
      http: { method: 'POST' },
      authorizer: { jwt: { claims: { sub: 'alice' } } },
    },
  } as unknown as Event;
  let r = await handler(base);
  assert.equal(r.statusCode, 400);
  assert.equal(JSON.parse(r.body!).error.code, 'INVALID_JSON');
  r = await handler({ ...base, body: ' '.repeat(65537) });
  assert.equal(r.statusCode, 413);
});
test('base64 HTTP API payloads are decoded', async () => {
  const r = await handler({
    rawPath: '/tasks',
    isBase64Encoded: true,
    body: Buffer.from(JSON.stringify({ title: 'Encoded' })).toString('base64'),
    requestContext: {
      requestId: 'base64',
      http: { method: 'POST' },
      authorizer: { jwt: { claims: { sub: 'alice' } } },
    },
  } as unknown as Event);
  assert.equal(r.statusCode, 201);
});
test('internal errors return generic messages with request ID', async () => {
  const broken = new MemoryRepository();
  broken.listTasks = async () => {
    throw Error('sensitive internal details');
  };
  const h = createHandler(new TaskNoteService(broken));
  const r = await h({
    rawPath: '/tasks',
    requestContext: {
      requestId: 'trace',
      http: { method: 'GET' },
      authorizer: { jwt: { claims: { sub: 'alice' } } },
    },
  } as unknown as Event);
  assert.equal(r.statusCode, 500);
  assert.equal(JSON.parse(r.body!).requestId, 'trace');
  assert.ok(!r.body!.includes('sensitive internal'));
});
