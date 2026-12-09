import React, { useEffect, useRef, useState } from 'react';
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
  Animated,
  type TextInputProps,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useApp } from '../hooks/use-app';
import type { Task, Note, Priority } from '../types';
import {
  elevationStyle,
  fonts,
  notePalette,
  priorityStyle,
  radius,
  spacing,
  typography,
  useLayout,
} from '../theme/tokens';
import { formatDueDate, localDate } from '../services/dates';
import { hapticImpact, hapticSelection, hapticSuccess } from '../services/haptics';
import { AppIcon, type AppIconName } from './app-icon';

export function Screen({
  children,
  refresh,
  refreshing = false,
  floating,
  toast,
}: {
  children: React.ReactNode;
  refresh?: () => unknown;
  refreshing?: boolean;
  floating?: React.ReactNode;
  toast?: React.ReactNode;
}) {
  const { colors: c } = useApp();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: layout.horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, 20) + (floating ? 88 : 28),
            gap: spacing.lg,
            width: '100%',
            maxWidth: layout.maxContentWidth,
            alignSelf: 'center',
          }}
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void refresh()}
                tintColor={c.primary}
                colors={[c.primary]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {toast}
      {floating}
    </SafeAreaView>
  );
}

export function Txt({
  children,
  muted = false,
  size = 15,
  bold = false,
  weight,
  color,
  style,
  selectable,
  numberOfLines,
}: {
  children: React.ReactNode;
  muted?: boolean;
  size?: number;
  bold?: boolean;
  weight?: TextStyle['fontWeight'];
  color?: string;
  style?: TextStyle | TextStyle[];
  selectable?: boolean;
  numberOfLines?: number;
}) {
  const { colors: c } = useApp();
  const resolvedWeight = weight ?? (bold ? '700' : '400');
  const fontFamily =
    resolvedWeight === '700' || resolvedWeight === '800'
      ? fonts.bold
      : resolvedWeight === '600'
        ? fonts.semibold
        : resolvedWeight === '500'
          ? fonts.medium
          : fonts.regular;
  return (
    <Text
      selectable={selectable}
      numberOfLines={numberOfLines}
      style={[
        {
          color: color ?? (muted ? c.muted : c.text),
          fontFamily,
          fontSize: size,
          lineHeight: Math.round(size * 1.42),
          // Reserve space for trailing glyph ink after the bundled fonts load on iOS.
          paddingRight: 2,
          paddingVertical: 1,
          flexShrink: 1,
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
  eyebrow,
  back = false,
  action,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  back?: boolean;
  action?: React.ReactNode;
}) {
  const { colors: c } = useApp();
  const layout = useLayout();
  return (
    <View style={{ gap: 4 }}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => ({
            minHeight: layout.minTouchTarget,
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <AppIcon name="chevronLeft" size={18} color={c.primary} weight="semibold" />
          <Txt size={15} weight="600" color={c.primary}>
            Back
          </Txt>
        </Pressable>
      )}
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
          {eyebrow && (
            <Txt color={c.muted} style={typography.eyebrow}>
              {eyebrow}
            </Txt>
          )}
          <Txt style={typography.pageTitle}>{title}</Txt>
          {subtitle && (
            <Txt muted size={14} style={{ marginTop: 1 }}>
              {subtitle}
            </Txt>
          )}
        </View>
        {action && <View style={{ flexShrink: 0 }}>{action}</View>}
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
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          padding: spacing.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          gap: spacing.md,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ListGroup({
  children,
  surface = false,
}: {
  children: React.ReactNode;
  surface?: boolean;
}) {
  const { colors: c } = useApp();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={{
        backgroundColor: surface ? c.surface : c.bg,
        borderRadius: surface ? radius.lg : 0,
        borderCurve: 'continuous',
        borderTopWidth: surface ? StyleSheet.hairlineWidth : StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderLeftWidth: surface ? StyleSheet.hairlineWidth : 0,
        borderRightWidth: surface ? StyleSheet.hairlineWidth : 0,
        borderColor: c.border,
        overflow: 'hidden',
      }}
    >
      {items.map((child, idx) => (
        <View key={idx}>
          {idx > 0 && (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: c.border,
                marginLeft: 48,
              }}
            />
          )}
          {child}
        </View>
      ))}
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
  compact = false,
  icon,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => unknown;
  secondary?: boolean;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  compact?: boolean;
  icon?: AppIconName;
  accessibilityLabel?: string;
}) {
  const { colors: c, reducedMotion } = useApp();
  const layout = useLayout();
  const scale = useRef(new Animated.Value(1)).current;
  const fg = secondary ? c.text : danger ? '#FFFFFF' : c.onPrimary;
  const bg = secondary ? c.surface : danger ? c.danger : c.primary;

  function animateTo(toValue: number) {
    if (reducedMotion) return;
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 50, bounciness: 3 }).start();
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: disabled || busy }}
        disabled={disabled || busy}
        onPressIn={() => animateTo(0.98)}
        onPressOut={() => animateTo(1)}
        onPress={() => {
          hapticImpact();
          void onPress();
        }}
        style={({ pressed }) => ({
          minHeight: compact ? layout.minTouchTarget : Math.max(layout.minTouchTarget, 50),
          borderRadius: radius.md,
          borderCurve: 'continuous',
          paddingHorizontal: compact ? 14 : 18,
          paddingVertical: compact ? 10 : 12,
          backgroundColor: bg,
          borderWidth: secondary ? StyleSheet.hairlineWidth : 0,
          borderColor: secondary ? c.border : undefined,
          opacity: disabled || busy ? 0.52 : pressed ? 0.86 : 1,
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
            {icon && <AppIcon name={icon} size={compact ? 16 : 18} color={fg} weight="semibold" />}
            <Text
              style={{
                color: fg,
                fontFamily: fonts.semibold,
                fontSize: compact ? 14 : 15,
                textAlign: 'center',
              }}
            >
              {title}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function Field({
  label,
  error,
  icon,
  right,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  icon?: AppIconName;
  right?: React.ReactNode;
}) {
  const { colors: c, isDark } = useApp();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} weight="600">
        {label}
      </Txt>
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: props.multiline ? 'flex-start' : 'center',
            backgroundColor: c.elevated,
            borderWidth: focused || error ? 1.5 : 1,
            borderColor: error ? c.danger : focused ? c.primary : c.border,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            paddingHorizontal: 14,
            minHeight: 48,
            gap: 10,
          },
          elevationStyle(1, isDark),
        ]}
      >
        {icon && (
          <View style={props.multiline ? { marginTop: 14 } : undefined}>
            <AppIcon name={icon} size={17} color={focused ? c.primary : c.muted} />
          </View>
        )}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={c.muted}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              color: c.text,
              paddingVertical: 13,
              fontSize: 15,
              textAlignVertical: props.multiline ? 'top' : 'center',
            },
            props.style,
          ]}
        />
        {right}
      </View>
      {error && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <AppIcon name="alert" size={14} color={c.danger} />
          <Txt color={c.danger} size={12} weight="500">
            {error}
          </Txt>
        </View>
      )}
    </View>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  label,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  label: string;
}) {
  const { colors: c } = useApp();
  const layout = useLayout();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.surface,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        paddingHorizontal: 13,
        minHeight: layout.minTouchTarget,
        gap: 9,
      }}
    >
      <AppIcon name="search" size={17} color={c.muted} />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        style={{ flex: 1, color: c.text, fontSize: 15, paddingVertical: 10 }}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Clear ${label.toLowerCase()}`}
          onPress={() => onChangeText('')}
          style={{
            minWidth: 36,
            minHeight: 36,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppIcon name="closeCircle" size={17} color={c.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function Chips<T extends string>({
  values,
  value,
  onChange,
  horizontal = false,
  accent = 'ink',
  format,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
  horizontal?: boolean;
  accent?: 'ink' | 'lavender' | 'blue';
  format?: (v: T) => string;
}) {
  const { colors: c } = useApp();
  const layout = useLayout();
  const activeBg =
    accent === 'lavender' ? c.lavender : accent === 'blue' ? c.blue : c.primary;
  const activeFg =
    accent === 'lavender' ? c.lavenderText : accent === 'blue' ? c.blueText : c.onPrimary;

  const items = values.map((v) => {
    const active = value === v;
    const label = format ? format(v) : v.replaceAll('_', ' ');
    return (
      <Pressable
        key={v}
        accessibilityRole="button"
        accessibilityLabel={v}
        accessibilityState={{ selected: active }}
        hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
        onPress={() => {
          hapticSelection();
          onChange(v);
        }}
        style={({ pressed }) => ({
          minHeight: layout.minTouchTarget,
          flexShrink: 0,
          alignSelf: 'center',
          justifyContent: 'center',
          paddingHorizontal: 14,
          paddingVertical: 7,
          borderRadius: radius.pill,
          backgroundColor: active ? activeBg : c.surface,
          borderWidth: active ? 0 : StyleSheet.hairlineWidth,
          borderColor: c.border,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Txt size={13} weight="600" color={active ? activeFg : c.muted} style={{ flexShrink: 0 }}>
          {label}
        </Txt>
      </Pressable>
    );
  });

  if (horizontal) {
    return (
      <View style={{ flexGrow: 0, flexShrink: 0, alignSelf: 'stretch' }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerStyle={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 4,
            paddingRight: spacing.lg,
          }}
        >
          {items}
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      {items}
    </View>
  );
}

export function EditorialProgress({
  completed,
  total,
  remainingToday,
  overdueCount,
}: {
  completed: number;
  total: number;
  remainingToday: number;
  overdueCount: number;
}) {
  const { colors: c, isDark, reducedMotion } = useApp();
  const ratio = total > 0 ? completed / total : 0;
  const pct = Math.round(ratio * 100);
  const anim = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(ratio);
      return;
    }
    Animated.timing(anim, {
      toValue: ratio,
      duration: 380,
      useNativeDriver: false,
    }).start();
  }, [ratio, reducedMotion, anim]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const summary =
    total === 0
      ? 'No tasks yet'
      : completed === total
        ? 'All tasks completed'
        : `${completed} of ${total} completed`;

  const detail =
    total === 0
      ? 'Capture a task to plan your day.'
      : overdueCount > 0
        ? `${remainingToday} due today · ${overdueCount} overdue`
        : remainingToday > 0
          ? `${remainingToday} ${remainingToday === 1 ? 'task' : 'tasks'} due today`
          : `${total - completed} remaining`;

  return (
    <View
      style={{
        backgroundColor: c.sage,
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        paddingHorizontal: 18,
        paddingVertical: 16,
        gap: 12,
      }}
    >
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt color={c.sageText} style={typography.eyebrow}>
            DAILY PROGRESS
          </Txt>
          <Txt size={18} weight="700" color={c.ink} style={{ letterSpacing: -0.3 }}>
            {summary}
          </Txt>
          <Txt size={13} weight="500" color={c.sageText}>
            {detail}
          </Txt>
        </View>
        <View
          style={{
            minWidth: 62,
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor: isDark ? 'rgba(140, 200, 163, 0.14)' : 'rgba(255, 255, 255, 0.65)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt size={20} weight="700" color={c.ink} style={{ letterSpacing: -0.5 }}>
            {pct}%
          </Txt>
        </View>
      </View>

      <View
        accessibilityLabel={`${pct} percent completed`}
        style={{
          height: 6,
          borderRadius: radius.pill,
          backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(34,43,69,0.12)',
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={{
            height: 6,
            borderRadius: radius.pill,
            width: widthInterpolated,
            backgroundColor: isDark ? c.sageText : c.ink,
          }}
        />
      </View>
    </View>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { colors: c } = useApp();
  const p = priorityStyle(priority, c);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: p.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: radius.pill,
      }}
    >
      <AppIcon name="flag" size={11} color={p.fg} />
      <Txt size={11} weight="600" color={p.fg}>
        {p.label}
      </Txt>
    </View>
  );
}

export function FloatingComposeBar({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors: c, isDark } = useApp();
  const layout = useLayout();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        hapticImpact();
        onPress();
      }}
      style={({ pressed }) => [
        {
          position: 'absolute',
          right: layout.horizontalPadding,
          bottom: 18,
          minHeight: Math.max(layout.minTouchTarget, 48),
          paddingHorizontal: 18,
          borderRadius: radius.pill,
          backgroundColor: c.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        elevationStyle(3, isDark),
      ]}
    >
      <AppIcon name="add" size={18} color={c.onPrimary} weight="bold" />
      <Txt size={14} weight="700" color={c.onPrimary}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function UndoToast({
  message,
  onUndo,
  onDismiss,
}: {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  const { colors: c, isDark } = useApp();
  const insets = useSafeAreaInsets();
  const bottomOffset =
    Platform.OS === 'ios'
      ? Math.max(insets.bottom, 34) + 76
      : Math.max(insets.bottom, 12) + 16;

  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <View
      style={[
        {
          position: 'absolute',
          left: 20,
          right: 20,
          bottom: bottomOffset,
          backgroundColor: isDark ? c.elevated : '#222B45',
          borderRadius: radius.md,
          borderCurve: 'continuous',
          paddingVertical: 12,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          borderWidth: isDark ? 1 : 0,
          borderColor: c.border,
        },
        elevationStyle(3, isDark),
      ]}
    >
      <Txt color="#FFFFFF" size={14} weight="500" style={{ flex: 1 }}>
        {message}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Undo"
        onPress={onUndo}
        style={{ paddingHorizontal: 10, paddingVertical: 6 }}
      >
        <Txt color="#B9DCC5" size={14} weight="700">
          Undo
        </Txt>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        onPress={onDismiss}
        style={{ padding: 4 }}
      >
        <AppIcon name="close" size={15} color="#A1A7B3" />
      </Pressable>
    </View>
  );
}

export function Empty({
  title,
  detail,
  icon = 'sparkles',
  action,
}: {
  title: string;
  detail: string;
  icon?: AppIconName;
  action?: React.ReactNode;
}) {
  const { colors: c } = useApp();
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        paddingVertical: 26,
        paddingHorizontal: 20,
        alignItems: 'center',
        gap: 8,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          borderCurve: 'continuous',
          backgroundColor: c.bg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon name={icon} size={20} color={c.muted} />
      </View>
      <Txt size={16} weight="700" style={{ textAlign: 'center', marginTop: 2 }}>
        {title}
      </Txt>
      <Txt muted size={14} style={{ textAlign: 'center', maxWidth: 280 }}>
        {detail}
      </Txt>
      {action && <View style={{ marginTop: 6 }}>{action}</View>}
    </View>
  );
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => unknown }) {
  const { colors: c } = useApp();
  return (
    <View
      style={{
        backgroundColor: c.dangerSoft,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        padding: 14,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <AppIcon name="alert" size={18} color={c.danger} />
        <Txt color={c.danger} size={14} weight="500" style={{ flex: 1 }}>
          {message}
        </Txt>
      </View>
      {retry && <Button title="Try again" onPress={retry} secondary compact />}
    </View>
  );
}

export function Skeleton() {
  const { colors: c } = useApp();
  return (
    <View accessibilityLabel="Loading your data" style={{ gap: 12 }}>
      {[104, 60, 60, 60].map((h, i) => (
        <View
          key={i}
          style={{
            backgroundColor: c.surface,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            height: h,
          }}
        />
      ))}
      <ActivityIndicator color={c.primary} />
    </View>
  );
}

export function Section({
  title,
  count,
  action,
  onPress,
}: {
  title: string;
  count?: number;
  action?: string;
  onPress?: () => void;
}) {
  const { colors: c } = useApp();
  const layout = useLayout();
  return (
    <View style={[styles.row, { marginTop: 4 }]}>
      <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt weight="600" style={[typography.sectionTitle, { flexShrink: 1 }]}>
          {title}
        </Txt>
        {typeof count === 'number' && (
          <Txt size={13} weight="600" color={c.muted}>
            {count}
          </Txt>
        )}
      </View>
      {action && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={({ pressed }) => ({
            minHeight: layout.minTouchTarget,
            flexShrink: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Txt color={c.blueText} size={13} weight="600">
            {action}
          </Txt>
          <AppIcon name="chevronRight" size={14} color={c.blueText} weight="semibold" />
        </Pressable>
      )}
    </View>
  );
}

export function TaskCard({ task, onToggle }: { task: Task; onToggle?: () => unknown }) {
  const { colors: c, reducedMotion } = useApp();
  const layout = useLayout();
  const done = task.status === 'COMPLETED';
  const overdue = !done && !!task.dueDate && task.dueDate < localDate();
  const p = priorityStyle(task.priority, c);
  const checkScale = useRef(new Animated.Value(1)).current;

  function handleToggle() {
    if (!onToggle) return;
    hapticSuccess();
    if (!reducedMotion) {
      Animated.sequence([
        Animated.spring(checkScale, { toValue: 1.2, useNativeDriver: true, speed: 55 }),
        Animated.spring(checkScale, { toValue: 1, useNativeDriver: true, speed: 40 }),
      ]).start();
    }
    void onToggle();
  }

  const ringColor = done
    ? c.sageText
    : task.priority === 'HIGH'
      ? c.danger
      : task.priority === 'MEDIUM'
        ? c.warning
        : c.muted;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 11,
        paddingHorizontal: 2,
        gap: 6,
        opacity: done ? 0.58 : 1,
      }}
    >
      {onToggle ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={`Complete ${task.title}`}
          onPress={handleToggle}
          style={{
            minWidth: layout.minTouchTarget,
            minHeight: layout.minTouchTarget,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: -6,
            marginLeft: -6,
          }}
        >
          <Animated.View style={{ transform: [{ scale: checkScale }] }}>
            <AppIcon
              name={done ? 'checkCircle' : 'circle'}
              size={22}
              color={ringColor}
              weight={done ? 'semibold' : 'regular'}
            />
          </Animated.View>
        </Pressable>
      ) : (
        <View style={{ width: 22, paddingTop: 2, alignItems: 'center' }}>
          <AppIcon name={done ? 'checkCircle' : 'circle'} size={18} color={ringColor} />
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open task ${task.title}`}
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.taskId } })}
        style={({ pressed }) => ({
          flex: 1,
          gap: 4,
          minHeight: layout.minTouchTarget - 8,
          justifyContent: 'center',
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Txt
          size={15}
          weight="500"
          color={done ? c.muted : c.text}
          style={{ textDecorationLine: done ? 'line-through' : 'none' }}
          numberOfLines={3}
        >
          {task.title}
        </Txt>

        {(task.dueDate ||
          task.reminderAt ||
          task.priority !== 'LOW' ||
          task.status === 'IN_PROGRESS' ||
          task.linkedNoteId) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              {task.dueDate && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <AppIcon name="calendar" size={12} color={overdue ? c.danger : c.muted} />
                  <Txt size={12} weight={overdue ? '600' : '500'} color={overdue ? c.danger : c.muted}>
                    {overdue ? `Overdue · ${formatDueDate(task.dueDate)}` : formatDueDate(task.dueDate)}
                  </Txt>
                </View>
              )}
              {task.reminderAt && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <AppIcon name="bell" size={12} color={c.muted} />
                  <Txt size={12} muted>
                    {new Date(task.reminderAt).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Txt>
                </View>
              )}
              {task.priority !== 'LOW' && !done && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <AppIcon name="flag" size={11} color={p.fg} />
                  <Txt size={12} weight="600" color={p.fg}>
                    {p.label}
                  </Txt>
                </View>
              )}
              {task.status === 'IN_PROGRESS' && (
                <Txt size={12} weight="600" color={c.lavenderText}>
                  In progress
                </Txt>
              )}
              {task.linkedNoteId && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <AppIcon name="notes" size={12} color={c.blueText} />
                  <Txt size={12} weight="500" color={c.blueText}>
                    Note
                  </Txt>
                </View>
              )}
            </View>
          )}
      </Pressable>
    </View>
  );
}

export const noteColors = {
  sand: notePalette.light.sand.bg,
  blue: notePalette.light.blue.bg,
  mint: notePalette.light.mint.bg,
  rose: notePalette.light.rose.bg,
  lavender: notePalette.light.lavender.bg,
};

export function NoteCard({
  note,
  compact = false,
  editorial = false,
  linkedTasksCount = 0,
}: {
  note: Note;
  compact?: boolean;
  editorial?: boolean;
  linkedTasksCount?: number;
}) {
  const { isDark } = useApp();
  const tone = notePalette[isDark ? 'dark' : 'light'][note.color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open note ${note.title}`}
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.noteId } })}
      style={({ pressed }) => ({
        opacity: pressed ? 0.85 : 1,
        flex: compact ? 1 : undefined,
      })}
    >
      <View
        style={{
          backgroundColor: tone.bg,
          borderColor: tone.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          padding: compact ? 14 : editorial ? 18 : 16,
          gap: 8,
          minHeight: compact ? 152 : undefined,
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: 6 }}>
          <View style={styles.row}>
            <Txt
              color={tone.accent}
              style={typography.eyebrow}
              numberOfLines={1}
            >
              {note.category.toUpperCase()}
            </Txt>
            {note.isPinned && <AppIcon name="pinFill" size={13} color={tone.accent} />}
          </View>
          <Txt
            size={compact ? 15 : 17}
            weight="700"
            style={{ letterSpacing: -0.25 }}
            numberOfLines={2}
          >
            {note.title}
          </Txt>
          <Txt muted size={13} numberOfLines={compact ? 3 : 3}>
            {note.content || 'No additional text'}
          </Txt>
        </View>
        <View style={[styles.row, { marginTop: 4 }]}>
          <Txt size={11} weight="600" color={tone.accent}>
            {new Date(note.updatedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })}
          </Txt>
          {linkedTasksCount > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <AppIcon name="link" size={12} color={tone.accent} />
              <Txt size={11} weight="600" color={tone.accent}>
                {linkedTasksCount}
              </Txt>
            </View>
          )}
        </View>
      </View>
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
