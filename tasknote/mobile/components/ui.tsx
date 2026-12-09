import React from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Alert,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '../hooks/use-app';
import type { Task, Note } from '../types';
export function Screen({
  children,
  refresh,
  refreshing = false,
}: {
  children: React.ReactNode;
  refresh?: () => unknown;
  refreshing?: boolean;
}) {
  const { colors: c } = useApp();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 22, paddingBottom: 40, gap: 18, flexGrow: 1 }}
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void refresh()}
                tintColor={c.primary}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Txt({
  children,
  muted = false,
  size = 15,
  bold = false,
  color,
  style,
  selectable,
}: {
  children: React.ReactNode;
  muted?: boolean;
  size?: number;
  bold?: boolean;
  color?: string;
  style?: object;
  selectable?: boolean;
}) {
  const { colors: c } = useApp();
  return (
    <Text
      selectable={selectable}
      style={[
        {
          color: color ?? (muted ? c.muted : c.text),
          fontSize: size,
          lineHeight: size * 1.45,
          fontWeight: bold ? '700' : '400',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Heading({
  title,
  subtitle,
  back = false,
  action,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Txt bold>← Back</Txt>
        </Pressable>
      )}
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt size={29} bold>
            {title}
          </Txt>
          {subtitle && <Txt muted>{subtitle}</Txt>}
        </View>
        {action}
      </View>
    </View>
  );
}
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { colors: c } = useApp();
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: 20,
          padding: 18,
          borderWidth: 1,
          borderColor: c.border,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  secondary = false,
  danger = false,
  busy = false,
  disabled = false,
  icon,
}: {
  title: string;
  onPress: () => unknown;
  secondary?: boolean;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  const { colors: c, isDark } = useApp();
  const fg = secondary ? c.primary : danger ? '#FFF' : isDark ? c.bg : '#FFF';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={() => void onPress()}
      style={({ pressed }) => ({
        minHeight: 50,
        borderRadius: 14,
        paddingHorizontal: 18,
        paddingVertical: 12,
        backgroundColor: secondary ? c.soft : danger ? c.danger : c.primary,
        opacity: disabled || busy?.valueOf() ? 0.55 : pressed ? 0.8 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      })}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={19} color={fg} />}
          <Text style={{ color: fg, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const { colors: c } = useApp();
  return (
    <View style={{ gap: 7 }}>
      <Txt bold size={13}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...props}
        style={[
          {
            backgroundColor: c.surface,
            color: c.text,
            borderWidth: 1,
            borderColor: error ? c.danger : c.border,
            borderRadius: 13,
            padding: 14,
            minHeight: 50,
            fontSize: 16,
            textAlignVertical: props.multiline ? 'top' : 'center',
          },
          props.style,
        ]}
      />
      {error && (
        <Txt color={c.danger} size={13}>
          {error}
        </Txt>
      )}
    </View>
  );
}
export function Chips<T extends string>({
  values,
  value,
  onChange,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { colors: c } = useApp();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {values.map((v) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: value === v }}
          onPress={() => onChange(v)}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: 12,
            backgroundColor: value === v ? c.primary : c.surface,
            borderWidth: 1,
            borderColor: value === v ? c.primary : c.border,
          }}
        >
          <Txt size={12} bold color={value === v ? c.bg : c.muted}>
            {v.replaceAll('_', ' ')}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
export function Empty({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <View style={{ paddingVertical: 18, gap: 10, alignItems: 'center' }}>
        <Txt size={23}>✧</Txt>
        <Txt size={18} bold>
          {title}
        </Txt>
        <Txt muted style={{ textAlign: 'center' }}>
          {detail}
        </Txt>
        {action}
      </View>
    </Card>
  );
}
export function ErrorBox({ message, retry }: { message: string; retry?: () => unknown }) {
  const { colors: c } = useApp();
  return (
    <Card>
      <Txt color={c.danger}>{message}</Txt>
      {retry && <Button title="Try again" onPress={retry} secondary />}
    </Card>
  );
}
export function Skeleton() {
  const { colors: c } = useApp();
  return (
    <View accessibilityLabel="Loading your data" style={{ gap: 14 }}>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: c.border,
            borderRadius: 20,
            height: i === 1 ? 130 : 92,
            opacity: 0.5,
          }}
        />
      ))}
      <ActivityIndicator color={c.primary} />
    </View>
  );
}
export function Section({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.row}>
      <Txt size={18} bold>
        {title}
      </Txt>
      {action && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Txt muted size={13}>
            {action} →
          </Txt>
        </Pressable>
      )}
    </View>
  );
}
export function TaskCard({ task, onToggle }: { task: Task; onToggle?: () => unknown }) {
  const { colors: c } = useApp();
  const done = task.status === 'COMPLETED';
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        {onToggle && (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={`Complete ${task.title}`}
            onPress={() => void onToggle()}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons
              name={done ? 'checkmark-circle' : 'ellipse-outline'}
              size={27}
              color={done ? c.primary : c.muted}
            />
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open task ${task.title}`}
          onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.taskId } })}
          style={{ flex: 1, gap: 7, minHeight: 48 }}
        >
          <Txt bold style={{ textDecorationLine: done ? 'line-through' : 'none' }}>
            {task.title}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Txt muted size={11}>
              {task.status.replaceAll('_', ' ')}
            </Txt>
            <Txt size={11} color={task.priority === 'HIGH' ? c.danger : c.muted}>
              {task.priority}
            </Txt>
            {task.dueDate && (
              <Txt muted size={11}>
                {task.dueDate}
              </Txt>
            )}
            {task.linkedNoteId && (
              <Ionicons name="document-text-outline" size={14} color={c.muted} />
            )}
          </View>
        </Pressable>
      </View>
    </Card>
  );
}
export const noteColors = {
  sand: '#FFF2D5',
  blue: '#E4F0FD',
  mint: '#E4F4EC',
  rose: '#FCE8EC',
  lavender: '#EEE9FC',
};
export function NoteCard({ note }: { note: Note }) {
  const { isDark } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.noteId } })}
    >
      <Card
        style={{ backgroundColor: isDark ? undefined : noteColors[note.color], borderWidth: 0 }}
      >
        <View style={styles.row}>
          <Txt size={11} muted bold>
            {note.category.toUpperCase()}
          </Txt>
          {note.isPinned && <Txt size={13}>◆</Txt>}
        </View>
        <Txt size={18} bold>
          {note.title}
        </Txt>
        <Txt muted size={14}>
          {note.content.slice(0, 160) || 'No additional text'}
        </Txt>
        <Txt size={11} muted>
          {new Date(note.updatedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </Txt>
      </Card>
    </Pressable>
  );
}
export function confirmDelete(kind: string, fn: () => Promise<unknown>) {
  Alert.alert(`Delete ${kind}?`, 'This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => void fn().catch((e) => Alert.alert('Could not delete', e.message)),
    },
  ]);
}
export async function perform(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    Alert.alert('Please try again', (e as Error).message);
  }
}
export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
