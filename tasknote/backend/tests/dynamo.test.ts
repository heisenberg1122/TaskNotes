import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { DynamoRepository } from '../repositories/dynamo';
test('mocked AWS SDK receives owner-scoped Query/Get keys and conditional writes', async () => {
  const commands: any[] = [];
  const client = {
    send: async (c: any) => {
      commands.push(c);
      return c.constructor.name === 'QueryCommand'
        ? { Items: [], LastEvaluatedKey: { userId: 'alice', taskId: 'last' } }
        : {};
    },
  } as unknown as DynamoDBDocumentClient;
  const repo = new DynamoRepository(client, 'test-tasks', 'test-notes');
  const page = await repo.listTasks('alice', 5);
  assert.equal(commands[0].constructor.name, 'QueryCommand');
  assert.deepEqual(commands[0].input.ExpressionAttributeValues, { ':u': 'alice' });
  assert.equal(commands[0].input.Limit, 5);
  await repo.getNote('alice', 'note');
  assert.deepEqual(commands[1].input.Key, { userId: 'alice', noteId: 'note' });
  await assert.rejects(repo.listTasks('bob', 5, page.nextCursor), /cursor/);
  assert.equal(commands.length, 2);
  const task = {
    userId: 'alice',
    taskId: 'id',
    title: 't',
    description: '',
    priority: 'LOW',
    status: 'PENDING',
    createdAt: 'now',
    updatedAt: 'now',
  } as const;
  await repo.putTask(task, true);
  assert.equal(commands[2].input.ConditionExpression, 'attribute_not_exists(#id)');
  await repo.putTask(task);
  assert.equal(commands[3].input.ConditionExpression, 'attribute_exists(#id)');
});
