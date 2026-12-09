import { useLocalSearchParams } from 'expo-router';
import { TaskEditorPage } from '../../components/task-editor';
export default function NewTask() {
  const { fromNote } = useLocalSearchParams<{ fromNote?: string }>();
  return <TaskEditorPage fromNote={fromNote} />;
}
