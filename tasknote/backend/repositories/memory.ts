import type { Repository } from './repository';
import type { Task, Note, Page } from '../types';
import { ApiError } from '../utils/errors';
export class MemoryRepository implements Repository {
  private tasks = new Map<string, Task>();
  private notes = new Map<string, Note>();
  private key(user: string, id: string) {
    return JSON.stringify([user, id]);
  }
  private page<T extends Task | Note>(
    map: Map<string, T>,
    user: string,
    limit: number,
    cursor?: string,
  ): Page<T> {
    const rows = [...map.values()]
      .filter((x) => x.userId === user)
      .sort((a, b) =>
        ('taskId' in a ? a.taskId : a.noteId).localeCompare('taskId' in b ? b.taskId : b.noteId),
      );
    let offset = 0;
    if (cursor) {
      try {
        const c = JSON.parse(Buffer.from(cursor, 'base64url').toString());
        if (c.user !== user || !Number.isInteger(c.offset) || c.offset < 0) throw Error();
        offset = c.offset;
      } catch {
        throw new ApiError(400, 'INVALID_CURSOR', 'Invalid pagination cursor.');
      }
    }
    return {
      items: structuredClone(rows.slice(offset, offset + limit)),
      nextCursor:
        offset + limit < rows.length
          ? Buffer.from(JSON.stringify({ user, offset: offset + limit })).toString('base64url')
          : undefined,
    };
  }
  async listTasks(u: string, l: number, c?: string) {
    return this.page(this.tasks, u, l, c);
  }
  async listNotes(u: string, l: number, c?: string) {
    return this.page(this.notes, u, l, c);
  }
  async getTask(u: string, id: string) {
    return structuredClone(this.tasks.get(this.key(u, id)));
  }
  async getNote(u: string, id: string) {
    return structuredClone(this.notes.get(this.key(u, id)));
  }
  async putTask(t: Task) {
    this.tasks.set(this.key(t.userId, t.taskId), structuredClone(t));
  }
  async putNote(n: Note) {
    this.notes.set(this.key(n.userId, n.noteId), structuredClone(n));
  }
  async deleteTask(u: string, id: string) {
    this.tasks.delete(this.key(u, id));
  }
  async deleteNote(u: string, id: string) {
    this.notes.delete(this.key(u, id));
  }
}
