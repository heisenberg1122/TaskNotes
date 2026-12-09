import { router } from 'expo-router';
import { Screen, Heading, Button } from '../components/ui';
export default function Missing() {
  return (
    <Screen>
      <Heading title="Page not found" />
      <Button title="Go home" onPress={() => router.replace('/')} />
    </Screen>
  );
}
