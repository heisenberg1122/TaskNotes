import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useApp } from '../hooks/use-app';
import { useActions } from '../hooks/use-data';
import { localDate } from '../services/dates';
import { hapticImpact, hapticSelection, hapticSuccess } from '../services/haptics';
import { elevationStyle, radius, useLayout } from '../theme/tokens';
import type { Priority } from '../types';
import { AppIcon } from './app-icon';
import { Txt } from './ui';

function addDays(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return localDate(d);
}

export function QuickAddSheet({
  visible,
  defaultDueDate,
  onClose,
}: {
  visible: boolean;
  defaultDueDate?: string;
  onClose: () => void;
}) {
  const { colors: c, isDark } = useApp();
  const a = useActions();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [dueDate, setDueDate] = useState<string | undefined>(defaultDueDate);
  const [error, setError] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setDueDate(defaultDueDate);
      setError('');
    }
  }, [visible, defaultDueDate]);

  const today = addDays(0);
  const tomorrow = addDays(1);

  async function submit() {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a task title.');
      return;
    }
    setError('');
    try {
      await a.saveTask({
        title: trimmed,
        description: '',
        status: 'PENDING',
        priority,
        dueDate,
      });
      hapticSuccess();
      setTitle('');
      setPriority('MEDIUM');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      presentationStyle="overFullScreen"
      animationType="fade"
      onShow={() => {
        setTimeout(() => inputRef.current?.focus(), 60);
      }}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1 }}>
        {/* Full-screen edge-to-edge dimmed backdrop (always covers status bar to bottom) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close quick add"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17, 20, 27, 0.42)' }]}
        />

        <KeyboardAvoidingView
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: 'flex-end' }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              {
                backgroundColor: c.elevated,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                borderCurve: 'continuous',
                paddingHorizontal: layout.horizontalPadding,
                paddingTop: 10,
                paddingBottom: keyboardVisible ? 12 : Math.max(insets.bottom, 16) + 6,
                gap: 11,
              },
              elevationStyle(3, isDark),
            ]}
          >
            <View style={{ alignItems: 'center', paddingBottom: 2 }}>
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: c.border,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Txt size={15} weight="700">
                Quick task
              </Txt>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open full task editor"
                onPress={() => {
                  hapticImpact();
                  onClose();
                  router.push({ pathname: '/task/new', params: { title, priority, dueDate } });
                }}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingHorizontal: 6,
                }}
              >
                <Txt size={13} weight="600" color={c.blueText}>
                  Full editor
                </Txt>
              </Pressable>
            </View>

            <TextInput
              ref={inputRef}
              accessibilityLabel="Quick task title"
              placeholder="What would you like to get done?"
              placeholderTextColor={c.muted}
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                if (error) setError('');
              }}
              onSubmitEditing={() => void submit()}
              returnKeyType="done"
              maxLength={160}
              style={{
                backgroundColor: c.surface,
                color: c.text,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 16,
                minHeight: 46,
                borderWidth: 1,
                borderColor: error ? c.danger : c.border,
              }}
            />

            {!!error && (
              <Txt size={12} weight="500" color={c.danger}>
                {error}
              </Txt>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0, flexShrink: 0 }}
              contentContainerStyle={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 2,
                paddingRight: 8,
              }}
            >
              {[
                { label: 'Today', value: today, icon: 'calendar' as const },
                { label: 'Tomorrow', value: tomorrow, icon: 'calendar' as const },
                { label: 'No date', value: undefined, icon: 'close' as const },
              ].map((opt) => {
                const active = dueDate === opt.value;
                return (
                  <Pressable
                    key={opt.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticSelection();
                      setDueDate(opt.value);
                    }}
                    style={{
                      minHeight: 36,
                      alignSelf: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: active ? c.blue : c.surface,
                      borderWidth: 1,
                      borderColor: active ? c.blueText : c.border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <AppIcon name={opt.icon} size={13} color={active ? c.blueText : c.muted} />
                    <Txt size={13} weight="600" color={active ? c.blueText : c.muted}>
                      {opt.label}
                    </Txt>
                  </Pressable>
                );
              })}

              {(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => {
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticSelection();
                      setPriority(p);
                    }}
                    style={{
                      minHeight: 36,
                      alignSelf: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: active
                        ? p === 'HIGH'
                          ? c.dangerSoft
                          : c.lavender
                        : c.surface,
                      borderWidth: 1,
                      borderColor: active
                        ? p === 'HIGH'
                          ? c.danger
                          : c.lavenderText
                        : c.border,
                      justifyContent: 'center',
                    }}
                  >
                    <Txt
                      size={13}
                      weight="600"
                      color={active ? (p === 'HIGH' ? c.danger : c.lavenderText) : c.muted}
                    >
                      {p === 'HIGH' ? 'High priority' : p === 'MEDIUM' ? 'Medium' : 'Low'}
                    </Txt>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, paddingTop: 2 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={onClose}
                style={{
                  flex: 1,
                  minHeight: layout.minTouchTarget,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: c.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt size={15} weight="600" color={c.muted}>
                  Cancel
                </Txt>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add task"
                disabled={a.busy}
                onPress={() => void submit()}
                style={({ pressed }) => ({
                  flex: 2,
                  minHeight: layout.minTouchTarget,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: c.primary,
                  opacity: a.busy ? 0.55 : pressed ? 0.88 : 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}
              >
                <AppIcon name="add" size={17} color={c.onPrimary} weight="bold" />
                <Txt size={15} weight="700" color={c.onPrimary}>
                  {a.busy ? 'Saving…' : 'Add task'}
                </Txt>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
