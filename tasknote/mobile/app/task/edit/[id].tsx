import { useLocalSearchParams } from 'expo-router';
import { TaskEditorPage } from '../../../components/task-editor';
export default function EditTask() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TaskEditorPage id={id} />;
}
