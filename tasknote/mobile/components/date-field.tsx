import React, { useState } from 'react';
import { Platform, View, Pressable } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Txt, Button } from './ui';
import { useApp } from '../hooks/use-app';
import { localDate } from '../services/dates';
export function DateField({
  label,
  value,
  onChange,
  time = false,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  time?: boolean;
}) {
  const { colors: c } = useApp();
  const [mode, setMode] = useState<'date' | 'time' | null>(null);
  const [draft, setDraft] = useState(new Date());
  const date = value ? new Date(time ? value : value + 'T12:00:00') : new Date();
  function changed(event: DateTimePickerEvent, d?: Date) {
    if (event.type === 'dismissed') {
      setMode(null);
      return;
    }
    if (!d) return;
    if (mode === 'date' && time) {
      setDraft(d);
      setMode('time');
      return;
    }
    if (time) {
      const selected = new Date(draft);
      selected.setHours(d.getHours(), d.getMinutes(), 0, 0);
      onChange(selected.toISOString());
    } else onChange(localDate(d));
    setMode(null);
  }
  return (
    <View style={{ gap: 8 }}>
      <Txt bold size={13}>
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setDraft(date);
          setMode('date');
        }}
        style={{
          minHeight: 50,
          padding: 14,
          borderRadius: 13,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
        }}
      >
        <Txt muted={!value}>
          {value
            ? time
              ? new Date(value).toLocaleString()
              : value
            : 'Choose date' + (time ? ' and time' : '')}
        </Txt>
      </Pressable>
      {value && <Button title="Clear" onPress={() => onChange(undefined)} secondary />}
      {mode && (
        <DateTimePicker
          key={mode}
          value={mode === 'time' ? draft : date}
          mode={mode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={changed}
        />
      )}
    </View>
  );
}
