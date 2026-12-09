import type { Note, Page, Task } from '../types';
export interface Repository {
  listTasks(userId: string, limit: number, cursor?: string): Promise<Page<Task>>;
  listNotes(userId: string, limit: number, cursor?: string): Promise<Page<Note>>;
  getTask(userId: string, id: string): Promise<Task | undefined>;
  getNote(userId: string, id: string): Promise<Note | undefined>;
  putTask(task: Task, create?: boolean): Promise<void>;
  putNote(note: Note, create?: boolean): Promise<void>;
  deleteTask(userId: string, id: string): Promise<void>;
  deleteNote(userId: string, id: string): Promise<void>;
}
