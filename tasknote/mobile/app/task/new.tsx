import { useLocalSearchParams } from 'expo-router';
import { TaskEditorPage } from '../../components/task-editor';
import { dateSchema } from '../../services/validation';
import type { Priority } from '../../types';
export default function NewTask() {
  const { fromNote, title, dueDate, priority } = useLocalSearchParams<{
    fromNote?: string; title?: string; dueDate?: string; priority?: string;
  }>();
  return <TaskEditorPage fromNote={fromNote} draft={{
    title,
    dueDate: dateSchema.safeParse(dueDate).success ? dueDate : undefined,
    priority: priority && ['LOW', 'MEDIUM', 'HIGH'].includes(priority) ? priority as Priority : undefined,
  }} />;
}
