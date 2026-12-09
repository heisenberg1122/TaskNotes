import React, { useState } from 'react';
import { Platform, View, Pressable } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { AppIcon } from './app-icon';
import { Txt } from './ui';
import { useApp } from '../hooks/use-app';
import { formatDueDate, localDate } from '../services/dates';
import { elevationStyle, radius } from '../theme/tokens';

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
  const { colors: c, isDark } = useApp();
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
    <View style={{ gap: 6 }}>
      <Txt weight="600" size={13}>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => {
            setDraft(date);
            setMode('date');
          }}
          style={({ pressed }) => [
            {
              flex: 1,
              minHeight: 50,
              paddingHorizontal: 14,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: c.elevated,
              borderWidth: 1,
              borderColor: value ? c.primary : c.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              opacity: pressed ? 0.82 : 1,
            },
            elevationStyle(1, isDark),
          ]}
        >
          <AppIcon
            name={time ? 'bell' : 'calendar'}
            size={18}
            color={value ? c.primary : c.muted}
          />
          <Txt muted={!value} size={15} style={{ flex: 1 }}>
            {value
              ? time
                ? new Date(value).toLocaleString()
                : formatDueDate(value)
              : 'Choose date' + (time ? ' and time' : '')}
          </Txt>
        </Pressable>
        {value && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            onPress={() => onChange(undefined)}
            style={{
              minWidth: 48,
              minHeight: 50,
              borderRadius: radius.md,
              backgroundColor: c.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="close" size={17} color={c.primary} />
          </Pressable>
        )}
      </View>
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
