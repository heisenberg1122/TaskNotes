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
  color: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}
export type TaskInput = Pick<
  Task,
  'title' | 'description' | 'status' | 'priority' | 'dueDate' | 'reminderAt' | 'linkedNoteId'
>;
export type NoteInput = Pick<Note, 'title' | 'content' | 'category' | 'color' | 'isPinned'>;
export interface Page<T> {
  items: T[];
  nextCursor?: string;
}
