import { Switch, View, Alert } from 'react-native';
import { useApp } from '../../hooks/use-app';
import { useRecords } from '../../hooks/use-data';
import { dashboard } from '../../services/dates';
import {
  Screen,
  Heading,
  Card,
  Txt,
  Button,
  Chips,
  Section,
  ErrorBox,
  Skeleton,
  perform,
} from '../../components/ui';
export default function Profile() {
  const app = useApp();
  const r = useRecords();
  const d = dashboard(r.tasks, r.notes);
  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title="Your space" subtitle="A few things that make TaskNote yours." />
      <Card>
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 20,
            backgroundColor: app.colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt size={28} bold>
            {app.session?.user.name.slice(0, 1).toUpperCase()}
          </Txt>
        </View>
        <Txt size={23} bold>
          {app.session?.user.name}
        </Txt>
        <Txt muted>{app.session?.user.email}</Txt>
        <Txt muted size={12}>
          {app.config?.mode === 'mock'
            ? 'Development account · stored on this device'
            : 'Cloud account · Amazon Cognito'}
        </Txt>
        <Txt size={11} muted selectable>
          Account ID: {app.session?.user.userId}
        </Txt>
      </Card>
      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : (
        <Card>
          <Section title="A little progress" />
          <Txt>
            {d.total} tasks · {d.completed} completed · {r.notes.length} notes
          </Txt>
          <Txt muted>
            {r.notes.filter((n) => n.isPinned).length} pinned notes · {d.overdue.length} overdue
            tasks
          </Txt>
        </Card>
      )}
      <Section title="Appearance" />
      <Chips
        values={['system', 'light', 'dark'] as const}
        value={app.theme}
        onChange={(t) => void perform(() => app.setTheme(t))}
      />
      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 15,
          }}
        >
          <View style={{ flex: 1 }}>
            <Txt bold>Task reminders</Txt>
            <Txt muted size={12}>
              Optional local notifications on this device.
            </Txt>
          </View>
          <Switch
            accessibilityLabel="Task reminders"
            value={app.notifications}
            onValueChange={(v) => void perform(() => app.setNotifications(v))}
            trackColor={{ true: app.colors.primary }}
          />
        </View>
      </Card>
      {r.reminderError && <ErrorBox message={r.reminderError} />}
      <Button
        title="Sign out"
        secondary
        onPress={() =>
          Alert.alert(
            'Sign out?',
            'Local reminders are cancelled on this device. Your saved data stays in your account.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', onPress: () => void perform(app.logout) },
            ],
          )
        }
      />
      <Txt muted size={12} style={{ textAlign: 'center' }}>
        TaskNote 1.0 · A little clarity, every day.
      </Txt>
    </Screen>
  );
}
