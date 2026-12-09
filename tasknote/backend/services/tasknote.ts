import { randomUUID } from 'node:crypto';
import type { Repository } from '../repositories/repository';
import type { Task, Note } from '../types';
import { taskCreate, taskPatch, taskFields, noteCreate, notePatch } from '../utils/validation';
import { missing } from '../utils/errors';
export class TaskNoteService {
  constructor(public repo: Repository) {}
  async task(u: string, id: string) {
    const t = await this.repo.getTask(u, id);
    if (!t) throw missing();
    return t;
  }
  async note(u: string, id: string) {
    const n = await this.repo.getNote(u, id);
    if (!n) throw missing();
    return n;
  }
  private async checkLink(u: string, id?: string | null) {
    if (id) await this.note(u, id);
  }
  async createTask(u: string, raw: unknown) {
    const v = taskCreate.parse(raw);
    await this.checkLink(u, v.linkedNoteId);
    const now = new Date().toISOString();
    const t: Task = {
      ...v,
      userId: u,
      taskId: randomUUID(),
      dueDate: v.dueDate ?? undefined,
      reminderAt: v.reminderAt ?? undefined,
      linkedNoteId: v.linkedNoteId ?? undefined,
      createdAt: now,
      updatedAt: now,
      completedAt: v.status === 'COMPLETED' ? now : undefined,
    };
    await this.repo.putTask(t, true);
    return t;
  }
  async updateTask(u: string, id: string, raw: unknown) {
    const v = taskPatch.parse(raw);
    const old = await this.task(u, id);
    await this.checkLink(u, v.linkedNoteId);
    const now = new Date().toISOString();
    const t: Task = {
      ...old,
      ...v,
      dueDate: v.dueDate === null ? undefined : (v.dueDate ?? old.dueDate),
      reminderAt: v.reminderAt === null ? undefined : (v.reminderAt ?? old.reminderAt),
      linkedNoteId: v.linkedNoteId === null ? undefined : (v.linkedNoteId ?? old.linkedNoteId),
      updatedAt: now,
    };
    t.completedAt = t.status === 'COMPLETED' ? (old.completedAt ?? now) : undefined;
    await this.repo.putTask(t);
    return t;
  }
  async createNote(u: string, raw: unknown) {
    const v = noteCreate.parse(raw);
    const now = new Date().toISOString();
    const n: Note = { ...v, userId: u, noteId: randomUUID(), createdAt: now, updatedAt: now };
    await this.repo.putNote(n, true);
    return n;
  }
  async updateNote(u: string, id: string, raw: unknown) {
    const v = notePatch.parse(raw);
    const old = await this.note(u, id);
    const n = { ...old, ...v, updatedAt: new Date().toISOString() };
    await this.repo.putNote(n);
    return n;
  }
  async deleteTask(u: string, id: string) {
    await this.task(u, id);
    await this.repo.deleteTask(u, id);
  }
  // Links are soft references: deleted notes never delete tasks. Clients show a removed-note state.
  async deleteNote(u: string, id: string) {
    await this.note(u, id);
    await this.repo.deleteNote(u, id);
  }
  async convert(u: string, id: string, raw: unknown) {
    const n = await this.note(u, id);
    const overrides = taskFields.partial().parse(raw);
    return this.createTask(u, {
      title: n.title,
      description: n.content,
      ...overrides,
      linkedNoteId: id,
    });
  }
}
