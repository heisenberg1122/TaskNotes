import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  GetCommand,
  PutCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';
import type { Repository } from './repository';
import type { Task, Note, Page } from '../types';
import { ApiError, missing } from '../utils/errors';
export class DynamoRepository implements Repository {
  constructor(
    private db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
      marshallOptions: { removeUndefinedValues: true },
    }),
    private tasks = process.env.TASKS_TABLE!,
    private notes = process.env.NOTES_TABLE!,
  ) {
    if (!tasks || !notes) throw new Error('TASKS_TABLE and NOTES_TABLE are required.');
  }
  private async list<T>(
    table: string,
    u: string,
    key: string,
    limit: number,
    cursor?: string,
  ): Promise<Page<T>> {
    let start;
    if (cursor) {
      try {
        start = JSON.parse(Buffer.from(cursor, 'base64url').toString());
        if (start.userId !== u || typeof start[key] !== 'string' || Object.keys(start).length !== 2)
          throw Error();
      } catch {
        throw new ApiError(400, 'INVALID_CURSOR', 'Invalid pagination cursor.');
      }
    }
    const r = await this.db.send(
      new QueryCommand({
        TableName: table,
        KeyConditionExpression: 'userId = :u',
        ExpressionAttributeValues: { ':u': u },
        Limit: limit,
        ExclusiveStartKey: start,
        ConsistentRead: true,
      }),
    );
    return {
      items: (r.Items ?? []) as T[],
      nextCursor: r.LastEvaluatedKey
        ? Buffer.from(JSON.stringify(r.LastEvaluatedKey)).toString('base64url')
        : undefined,
    };
  }
  listTasks(u: string, l: number, c?: string) {
    return this.list<Task>(this.tasks, u, 'taskId', l, c);
  }
  listNotes(u: string, l: number, c?: string) {
    return this.list<Note>(this.notes, u, 'noteId', l, c);
  }
  private async get<T>(table: string, key: Record<string, string>) {
    return (
      await this.db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }))
    ).Item as T | undefined;
  }
  getTask(u: string, id: string) {
    return this.get<Task>(this.tasks, { userId: u, taskId: id });
  }
  getNote(u: string, id: string) {
    return this.get<Note>(this.notes, { userId: u, noteId: id });
  }
  private async put(table: string, item: Task | Note, create: boolean, key: string) {
    try {
      await this.db.send(
        new PutCommand({
          TableName: table,
          Item: item,
          ConditionExpression: create ? 'attribute_not_exists(#id)' : 'attribute_exists(#id)',
          ExpressionAttributeNames: { '#id': key },
        }),
      );
    } catch (e) {
      if ((e as Error).name === 'ConditionalCheckFailedException') {
        if (create) throw new ApiError(409, 'CONFLICT', 'Record already exists.');
        throw missing();
      }
      throw e;
    }
  }
  putTask(t: Task, c = false) {
    return this.put(this.tasks, t, c, 'taskId');
  }
  putNote(n: Note, c = false) {
    return this.put(this.notes, n, c, 'noteId');
  }
  async deleteTask(u: string, id: string) {
    await this.db.send(
      new DeleteCommand({ TableName: this.tasks, Key: { userId: u, taskId: id } }),
    );
  }
  async deleteNote(u: string, id: string) {
    await this.db.send(
      new DeleteCommand({ TableName: this.notes, Key: { userId: u, noteId: id } }),
    );
  }
}
