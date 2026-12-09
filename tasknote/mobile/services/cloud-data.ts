import type { AuthService, DataService, Task, Note, TaskInput, NoteInput } from '../types';
import { SessionExpired } from './cloud-auth';
export class CloudData implements DataService {
  setStatus(id: string, status: Task['status']) {
    return this.request<Task>(`/tasks/${id}/status`, 'PATCH', { status });
  }
  constructor(
    private url: string,
    private auth: AuthService,
    private expired: () => void,
  ) {}
  private async request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    let token: string;
    try {
      token = await this.auth.token();
    } catch (e) {
      if (e instanceof SessionExpired) this.expired();
      throw e;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(this.url.replace(/\/$/, '') + path, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
      const payload = await r.json();
      if (r.status === 401) {
        this.expired();
        throw new SessionExpired('Session expired. Sign in again.');
      }
      if (!r.ok) throw Error(payload.error?.message ?? `Request failed (${r.status}).`);
      return payload.data as T;
    } catch (e) {
      if ((e as Error).name === 'AbortError')
        throw Error('Request timed out. Check your connection.');
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
  private async all<T>(path: string) {
    const items: T[] = [];
    let cursor: string | undefined;
    do {
      const r = await this.request<{ items: T[]; nextCursor?: string }>(
        path + '?limit=100' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
      );
      items.push(...r.items);
      cursor = r.nextCursor;
    } while (cursor);
    return items;
  }
  tasks() {
    return this.all<Task>('/tasks');
  }
  notes() {
    return this.all<Note>('/notes');
  }
  task(id: string) {
    return this.request<Task>(`/tasks/${id}`);
  }
  note(id: string) {
    return this.request<Note>(`/notes/${id}`);
  }
  saveTask(input: TaskInput, id?: string) {
    return this.request<Task>('/tasks' + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', {
      ...input,
      ...(id
        ? {
            dueDate: input.dueDate ?? null,
            reminderAt: input.reminderAt ?? null,
            linkedNoteId: input.linkedNoteId ?? null,
          }
        : {}),
    });
  }
  async deleteTask(id: string) {
    await this.request(`/tasks/${id}`, 'DELETE');
  }
  saveNote(input: NoteInput, id?: string) {
    return this.request<Note>('/notes' + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', input);
  }
  async deleteNote(id: string) {
    await this.request(`/notes/${id}`, 'DELETE');
  }
  link(id: string, noteId?: string) {
    return this.request<Task>(
      `/tasks/${id}/link-note`,
      noteId ? 'PATCH' : 'DELETE',
      noteId ? { linkedNoteId: noteId } : undefined,
    );
  }
  convert(noteId: string, input: TaskInput) {
    return this.request<Task>(`/notes/${noteId}/convert-to-task`, 'POST', input);
  }
}
