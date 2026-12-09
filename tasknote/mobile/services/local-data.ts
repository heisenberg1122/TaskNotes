import type { DataService, Task, Note, TaskInput, NoteInput } from '../types';
import { taskSchema, noteSchema } from './validation';
export interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type Store = { tasks: Task[]; notes: Note[] };
// A single serialized write queue prevents lost updates from quick consecutive taps.
export class LocalData implements DataService {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(
    private storage: Storage,
    private user: () => string,
    private uuid: () => string,
  ) {}
  private key(u: string) {
    return `tasknote:data:v1:${u}`;
  }
  private async read(u: string): Promise<Store> {
    const raw = await this.storage.getItem(this.key(u));
    if (!raw) return { tasks: [], notes: [] };
    const data = JSON.parse(raw) as Store;
    if (!Array.isArray(data.tasks) || !Array.isArray(data.notes))
      throw Error('Local data could not be read.');
    return {
      tasks: data.tasks.filter((t) => t.userId === u),
      notes: data.notes.filter((n) => n.userId === u),
    };
  }
  private mutate<T>(fn: (s: Store, u: string) => T): Promise<T> {
    const u = this.user();
    const next = this.queue.then(async () => {
      const s = await this.read(u);
      const r = fn(s, u);
      await this.storage.setItem(this.key(u), JSON.stringify(s));
      return r;
    });
    this.queue = next.catch(() => {});
    return next;
  }
  async tasks() {
    await this.queue;
    return (await this.read(this.user())).tasks;
  }
  async notes() {
    await this.queue;
    return (await this.read(this.user())).notes;
  }
  async task(id: string) {
    const t = (await this.tasks()).find((t) => t.taskId === id);
    if (!t) throw Error('Task not found.');
    return t;
  }
  async setStatus(id: string, status: Task['status']) {
    const { userId, taskId, createdAt, updatedAt, completedAt, ...input } = await this.task(id);
    return this.saveTask({ ...input, status }, id);
  }
  async note(id: string) {
    const n = (await this.notes()).find((n) => n.noteId === id);
    if (!n) throw Error('Note not found.');
    return n;
  }
  saveTask(input: TaskInput, id?: string) {
    const v = taskSchema.parse(input);
    return this.mutate((s, u) => {
      const old = id ? s.tasks.find((t) => t.taskId === id) : undefined;
      if (id && !old) throw Error('Task not found.');
      if (v.linkedNoteId && !s.notes.some((n) => n.noteId === v.linkedNoteId))
        throw Error('Linked note is unavailable.');
      const now = new Date().toISOString();
      const t: Task = {
        ...v,
        userId: u,
        taskId: id ?? this.uuid(),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        completedAt: v.status === 'COMPLETED' ? (old?.completedAt ?? now) : undefined,
      };
      s.tasks = [...s.tasks.filter((t) => t.taskId !== id), t];
      return t;
    });
  }
  deleteTask(id: string) {
    return this.mutate((s) => {
      if (!s.tasks.some((t) => t.taskId === id)) throw Error('Task not found.');
      s.tasks = s.tasks.filter((t) => t.taskId !== id);
    });
  }
  saveNote(input: NoteInput, id?: string) {
    const v = noteSchema.parse(input);
    return this.mutate((s, u) => {
      const old = id ? s.notes.find((n) => n.noteId === id) : undefined;
      if (id && !old) throw Error('Note not found.');
      const now = new Date().toISOString();
      const n: Note = {
        ...v,
        userId: u,
        noteId: id ?? this.uuid(),
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
      };
      s.notes = [...s.notes.filter((n) => n.noteId !== id), n];
      return n;
    });
  }
  deleteNote(id: string) {
    return this.mutate((s) => {
      if (!s.notes.some((n) => n.noteId === id)) throw Error('Note not found.');
      s.notes = s.notes.filter((n) => n.noteId !== id);
      s.tasks = s.tasks.map((t) =>
        t.linkedNoteId === id
          ? { ...t, linkedNoteId: undefined, updatedAt: new Date().toISOString() }
          : t,
      );
    });
  }
  async link(id: string, noteId?: string) {
    const t = await this.task(id);
    const { userId, taskId, createdAt, updatedAt, completedAt, ...input } = t;
    return this.saveTask({ ...input, linkedNoteId: noteId }, id);
  }
  async convert(noteId: string, input: TaskInput) {
    await this.note(noteId);
    return this.saveTask({ ...input, linkedNoteId: noteId });
  }
}
