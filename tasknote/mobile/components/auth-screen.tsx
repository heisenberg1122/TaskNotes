import React, { forwardRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '../hooks/use-app';
import { authStyle, fonts, radius, spacing, useLayout } from '../theme/tokens';
import { hapticImpact } from '../services/haptics';
import { AppIcon, type AppIconName } from './app-icon';
import { Txt } from './ui';

export function AuthScreen({
  hero,
  subtitle,
  title,
  icon,
  children,
}: {
  hero: string;
  subtitle: string;
  title: string;
  icon?: AppIconName;
  children: React.ReactNode;
}) {
  const { colors: c } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const gutter = layout.compact ? layout.horizontalPadding : authStyle.horizontalPadding;
  const compactHero = layout.compact || layout.height < 650 || layout.largeText;
  return (
    <SafeAreaView
      testID="auth-screen"
      style={{ flex: 1, backgroundColor: c.bg }}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style="light" />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: c.authHeader,
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          testID="auth-scroll"
          style={{ backgroundColor: c.bg }}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            width: '100%',
            maxWidth: authStyle.maxWidth,
            alignSelf: 'center',
          }}
        >
          {/* Cover the top bounce area without exposing navy at the bottom. */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -layout.height,
              left: 0,
              right: 0,
              height: layout.height,
              backgroundColor: c.authHeader,
            }}
          />
          <View
            testID="auth-hero"
            style={{
              backgroundColor: c.authHeader,
              paddingHorizontal: gutter,
              paddingVertical: compactHero ? spacing.xl : spacing.xxl,
              gap: spacing.xxl,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: authStyle.logoSize,
                  height: authStyle.logoSize,
                  borderRadius: authStyle.logoRadius,
                  borderCurve: 'continuous',
                  backgroundColor: c.authHeaderIcon,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="notes" size={20} color={c.authHeaderText} />
              </View>
              <Txt size={17} weight="700" color={c.authHeaderText}>
                TaskNote
              </Txt>
            </View>
            <View style={{ gap: spacing.md }}>
              <Text
                style={[
                  compactHero ? authStyle.heroCompact : authStyle.hero,
                  { color: c.authHeaderText },
                ]}
              >
                {hero}
              </Text>
              <Txt size={14} color={c.authHeaderMuted}>
                {subtitle}
              </Txt>
            </View>
          </View>
          <View style={{ flexGrow: 1, backgroundColor: c.authHeader }}>
            <View
              testID="auth-card"
              style={{
                flexGrow: 1,
                backgroundColor: c.bg,
                borderTopLeftRadius: authStyle.cardRadius,
                borderTopRightRadius: authStyle.cardRadius,
                borderCurve: 'continuous',
                borderWidth: 0,
                paddingHorizontal: gutter,
                paddingTop: spacing.xxl,
                paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md,
                gap: spacing.lg,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                {icon && (
                  <View accessible={false} importantForAccessibility="no-hide-descendants">
                    <AppIcon name={icon} size={22} color={c.ink} />
                  </View>
                )}
                <Text
                  accessibilityRole="header"
                  style={[authStyle.title, { flex: 1, color: c.ink }]}
                >
                  {title}
                </Text>
              </View>
              {children}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const AuthField = forwardRef<
  React.ComponentRef<typeof TextInput>,
  TextInputProps & {
    label: string;
    error?: string;
    right?: React.ReactNode;
    labelAction?: React.ReactNode;
    code?: boolean;
  }
>(function AuthField({ label, error, right, labelAction, code = false, style, ...props }, ref) {
  const { colors: c } = useApp();
  const [focused, setFocused] = useState(false);
  const layout = useLayout();
  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.xs,
        }}
      >
        <Txt size={13} weight="500">
          {label}
        </Txt>
        {labelAction}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.surface,
          minHeight: authStyle.fieldHeight,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          borderWidth: focused || error ? 1.5 : 1,
          borderColor: error ? c.danger : focused ? c.primary : c.border,
          paddingHorizontal: spacing.md,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={c.muted}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              minWidth: 0,
              paddingVertical: spacing.md,
              color: c.text,
              fontFamily: fonts.regular,
              fontSize: 16,
            },
            code && {
              ...authStyle.code,
              letterSpacing: layout.largeText ? 0 : authStyle.code.letterSpacing,
              textAlign: 'center',
            },
            style,
          ]}
        />
        {right}
      </View>
      {!!error && (
        <View accessibilityLiveRegion="polite">
          <Txt size={12} color={c.danger} selectable>
            {error}
          </Txt>
        </View>
      )}
    </View>
  );
});

export function AuthButton({
  title,
  busy = false,
  disabled = false,
  onPress,
}: {
  title: string;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => unknown;
}) {
  const { colors: c } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        hapticImpact();
        void onPress();
      }}
      style={({ pressed }) => ({
        minHeight: authStyle.buttonHeight,
        borderRadius: authStyle.buttonRadius,
        borderCurve: 'continuous',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: c.primary,
        opacity: disabled || busy ? 0.52 : pressed ? 0.8 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
      })}
    >
      {busy ? (
        <ActivityIndicator color={c.onPrimary} />
      ) : (
        <>
          <Txt size={15} weight="600" color={c.onPrimary}>
            {title}
          </Txt>
          <View accessible={false} importantForAccessibility="no-hide-descendants">
            <AppIcon name="chevronRight" size={18} color={c.onPrimary} />
          </View>
        </>
      )}
    </Pressable>
  );
}
