import { useLocalSearchParams } from 'expo-router';
import { NoteEditorPage } from '../../../components/note-editor';
export default function EditNote() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <NoteEditorPage id={id} />;
}
