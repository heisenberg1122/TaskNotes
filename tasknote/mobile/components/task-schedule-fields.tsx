import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker from '@expo/ui/community/datetime-picker';
import { AppIcon, type AppIconName } from './app-icon';
import { Button, Txt } from './ui';
import { useApp } from '../hooks/use-app';
import { formatDueDate, localDate, reminderDate } from '../services/dates';
import { radius } from '../theme/tokens';

type Picker = 'due' | 'reminderDate' | 'reminderTime';

export function TaskScheduleFields({ dueDate, reminderAt, onDueChange, onReminderChange }: {
  dueDate?: string;
  reminderAt?: string;
  onDueChange: (value?: string) => void;
  onReminderChange: (value?: string) => void;
}) {
  const { colors: c, isDark } = useApp();
  const [picker, setPicker] = useState<Picker | null>(null);
  const [draft, setDraft] = useState(new Date());
  const [error, setError] = useState('');
  const reminder = reminderDate(reminderAt, dueDate);
  const reminderDay = localDate(reminder);
  const clock = (date: Date) => date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  function open(next: Picker) {
    setError('');
    if (next === 'due') setDraft(new Date((dueDate ?? localDate()) + 'T12:00:00'));
    else if (!picker || picker === 'due') setDraft(reminder);
    setPicker(next);
  }

  function close() {
    setPicker(null);
    setError('');
  }

  function save() {
    if (picker === 'due') onDueChange(localDate(draft));
    else {
      if (picker === 'reminderDate' && !reminderAt) {
        setPicker('reminderTime');
        return;
      }
      if (draft.getTime() <= Date.now()) {
        setError('Choose a later time or change the reminder date.');
        return;
      }
      onReminderChange(draft.toISOString());
    }
    close();
  }

  function field(label: string, text: string, icon: AppIconName, action: () => void, clear?: () => void) {
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={action}
          style={({ pressed }) => ({ flex: 1, minHeight: 50, padding: 14, borderRadius: radius.md,
            backgroundColor: c.elevated, flexDirection: 'row', alignItems: 'center', gap: 10,
            opacity: pressed ? 0.8 : 1 })}>
          <AppIcon name={icon} size={18} color={c.primary} />
          <Txt size={15} style={{ flex: 1 }}>{text}</Txt>
        </Pressable>
        {clear && <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label.toLowerCase()}`}
          onPress={() => { clear(); close(); }}
          style={{ minWidth: 48, minHeight: 50, borderRadius: radius.md, backgroundColor: c.soft,
            alignItems: 'center', justifyContent: 'center' }}>
          <AppIcon name="close" size={17} color={c.primary} />
        </Pressable>}
      </View>
    );
  }

  function editor() {
    const time = picker === 'reminderTime';
    return <View style={{ gap: 10 }}>
      <Txt weight="600" size={13}>
        {picker === 'due' ? 'Choose a due date' : time ? `Reminder on ${formatDueDate(localDate(draft))}` : 'Choose a reminder date'}
      </Txt>
      <DateTimePicker testID="schedule-picker" value={draft} mode={time ? 'time' : 'date'}
        presentation="inline" display={time ? 'spinner' : Platform.OS === 'ios' ? 'inline' : 'default'}
        themeVariant={isDark ? 'dark' : 'light'} accentColor={c.primary}
        onValueChange={(_event, selected) => {
          setError('');
          setDraft((previous) => {
            const next = new Date(previous);
            if (time) next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
            else next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
            return next;
          });
        }} />
      {error ? <View accessibilityRole="alert"><Txt color={c.danger} size={13}>{error}</Txt></View> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Cancel" secondary compact onPress={close} /></View>
        <View style={{ flex: 1 }}><Button title="Done" compact onPress={save} /></View>
      </View>
    </View>;
  }

  return <View style={{ gap: 14 }}>
    <Txt weight="600" size={13}>Due date (optional)</Txt>
    {field('Due date', dueDate ? formatDueDate(dueDate) : 'Choose date', 'calendar', () => open('due'),
      dueDate ? () => onDueChange(undefined) : undefined)}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {['Today', 'Tomorrow'].map((label, offset) => <Pressable key={label} accessibilityRole="button"
        accessibilityLabel={`Due ${label.toLowerCase()}`} onPress={() => {
          const day = new Date(); day.setDate(day.getDate() + offset);
          onDueChange(localDate(day)); close();
        }} style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: c.soft }}>
        <Txt size={13} color={c.primary}>{label}</Txt>
      </Pressable>)}
    </View>
    {picker === 'due' && editor()}
    <Txt weight="600" size={13}>Reminder (optional)</Txt>
    {field('Reminder time', reminderAt ? clock(new Date(reminderAt)) : 'Choose time', 'bell', () => open('reminderTime'),
      reminderAt ? () => onReminderChange(undefined) : undefined)}
    <Pressable accessibilityRole="button" accessibilityLabel="Reminder date" onPress={() => open('reminderDate')}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
      <Txt size={13} color={c.primary}>On {formatDueDate(reminderDay)} · Change date</Txt>
    </Pressable>
    {(picker === 'reminderDate' || picker === 'reminderTime') && editor()}
    <Txt muted size={12}>Reminders notify you on this device. Choose any future time, including later today.</Txt>
  </View>;
}
