import { Switch, View, Alert } from 'react-native';
import { AppIcon } from '../../components/app-icon';
import { useApp } from '../../hooks/use-app';
import { useRecords } from '../../hooks/use-data';
import { dashboard } from '../../services/dates';
import { radius } from '../../theme/tokens';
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
  const { colors: c } = app;
  const r = useRecords();
  const d = dashboard(r.tasks, r.notes);

  const initials = (app.session?.user.name ?? 'T')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const isCloud = app.config?.mode === 'cloud';
  const cloudOk = isCloud && !r.error;

  return (
    <Screen refresh={r.refresh} refreshing={r.refreshing}>
      <Heading title="Profile" subtitle="Account, appearance, and preferences." />

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 20,
              backgroundColor: c.soft,
              borderWidth: 1,
              borderColor: c.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt size={22} weight="700" color={c.primary}>
              {initials}
            </Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={20} weight="700">
              {app.session?.user.name}
            </Txt>
            <Txt muted size={14}>
              {app.session?.user.email}
            </Txt>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: isCloud ? (cloudOk ? c.successSoft : c.dangerSoft) : c.soft,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: radius.md,
          }}
        >
          <AppIcon
            name={
              isCloud
                ? cloudOk
                  ? 'cloudDone'
                  : 'cloudOff'
                : 'device'
            }
            size={17}
            color={isCloud ? (cloudOk ? c.success : c.danger) : c.primary}
          />
          <Txt
            size={12}
            weight="600"
            color={isCloud ? (cloudOk ? c.success : c.danger) : c.primary}
            style={{ flex: 1 }}
          >
            {isCloud
              ? cloudOk
                ? `Cloud synced · AWS (${app.config?.region})`
                : 'Cloud connection issue · Pull to retry'
              : 'Local development mode · Stored on this device'}
          </Txt>
        </View>

        <Txt size={11} muted selectable>
          Account ID: {app.session?.user.userId}
        </Txt>
      </Card>

      {r.loading ? (
        <Skeleton />
      ) : r.error ? (
        <ErrorBox message={r.error} retry={r.refresh} />
      ) : (
        <Card style={{ gap: 14 }}>
          <Section title="Productivity summary" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { label: 'Tasks', value: d.total, icon: 'tasks' as const },
              { label: 'Completed', value: d.completed, icon: 'checkCircle' as const },
              { label: 'Notes', value: r.notes.length, icon: 'notes' as const },
            ].map((item) => (
              <View
                key={item.label}
                style={{
                  flex: 1,
                  backgroundColor: c.bg,
                  borderRadius: radius.md,
                  padding: 12,
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <AppIcon name={item.icon} size={17} color={c.ink} />
                <Txt size={20} weight="700">
                  {item.value}
                </Txt>
                <Txt muted size={11} weight="500">
                  {item.label}
                </Txt>
              </View>
            ))}
          </View>
          <Txt muted size={13}>
            {Math.round(d.progress * 100)}% completion rate ·{' '}
            {r.notes.filter((n) => n.isPinned).length} pinned notes · {d.overdue.length} overdue
          </Txt>
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <AppIcon name="palette" size={18} color={c.ink} />
          <Txt weight="600" size={15}>
            Appearance
          </Txt>
        </View>
        <Txt muted size={13}>
          Choose light, dark, or match your device theme automatically.
        </Txt>
        <Chips
          values={['system', 'light', 'dark'] as const}
          value={app.theme}
          onChange={(t) => void perform(() => app.setTheme(t))}
          format={(t) => t[0].toUpperCase() + t.slice(1)}
        />
      </Card>

      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <AppIcon name="bell" size={19} color={c.ink} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt weight="600">Task reminders</Txt>
              <Txt muted size={12}>
                Local notifications on this device for scheduled tasks.
              </Txt>
            </View>
          </View>
          <Switch
            accessibilityLabel="Task reminders"
            value={app.notifications}
            onValueChange={(v) => void perform(() => app.setNotifications(v))}
            trackColor={{ true: c.primary }}
          />
        </View>
      </Card>

      {!!r.reminderError && <ErrorBox message={r.reminderError} />}

      <Button
        title="Sign out"
        icon="logout"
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
        TaskNote 1.0 · Make room for what matters.
      </Txt>
    </Screen>
  );
}
