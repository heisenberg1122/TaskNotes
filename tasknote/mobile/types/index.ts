export type Status = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export interface Task {
  userId: string;
  taskId: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  dueDate?: string;
  reminderAt?: string;
  linkedNoteId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}
export interface Note {
  userId: string;
  noteId: string;
  title: string;
  content: string;
  category: string;
  color: 'sand' | 'blue' | 'mint' | 'rose' | 'lavender';
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}
export type TaskInput = Pick<
  Task,
  'title' | 'description' | 'status' | 'priority' | 'dueDate' | 'reminderAt' | 'linkedNoteId'
>;
export type NoteInput = Pick<Note, 'title' | 'content' | 'category' | 'color' | 'isPinned'>;
export interface User {
  userId: string;
  name: string;
  email: string;
}
export interface Session {
  user: User;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}
export interface AuthService {
  restore(): Promise<Session | null>;
  login(email: string, password: string): Promise<Session>;
  register(name: string, email: string, password: string): Promise<void>;
  verify(email: string, code: string): Promise<void>;
  resend(email: string): Promise<void>;
  forgot(email: string): Promise<void>;
  reset(email: string, code: string, password: string): Promise<void>;
  logout(): Promise<void>;
  token(): Promise<string>;
}
export interface DataService {
  setStatus(id: string, status: Status): Promise<Task>;
  tasks(): Promise<Task[]>;
  notes(): Promise<Note[]>;
  task(id: string): Promise<Task>;
  note(id: string): Promise<Note>;
  saveTask(input: TaskInput, id?: string): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  saveNote(input: NoteInput, id?: string): Promise<Note>;
  deleteNote(id: string): Promise<void>;
  link(taskId: string, noteId?: string): Promise<Task>;
  convert(noteId: string, input: TaskInput): Promise<Task>;
}
