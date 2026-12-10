import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { AppIcon } from './app-icon';
import { Txt, ErrorBox, Card } from './ui';
import { AuthScreen, AuthField as Field, AuthButton as Button } from './auth-screen';
import { loginSchema, registerSchema } from '../services/validation';
import { useApp } from '../hooks/use-app';
import { radius, spacing, useLayout } from '../theme/tokens';

export function AuthForm({ register = false }: { register?: boolean }) {
  const { auth, login, config, colors: c } = useApp();
  const layout = useLayout();
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const params = useLocalSearchParams<{ email?: string; notice?: string }>();
  const schema = register ? registerSchema : loginSchema.extend({ name: z.string() });
  const {
    control,
    handleSubmit,
    getValues,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: params.email ?? '', password: '' },
  });

  const submit = handleSubmit(async (v) => {
    setError('');
    try {
      if (register) {
        await auth!.register(v.name, v.email, v.password);
        router.push({ pathname: '/(auth)/verify', params: { email: v.email } });
      } else await login(v.email, v.password);
    } catch (e) {
      if (!register && (e as Error).name === 'UserNotConfirmedException') {
        router.push({ pathname: '/(auth)/verify', params: { email: v.email } });
      } else setError((e as Error).message);
    }
  });

  return (
    <AuthScreen
      hero={register ? 'A fresh start,\nall in one place.' : 'Your day,\na little clearer.'}
      subtitle={
        register
          ? 'A little space for your plans, thoughts, and everything ahead.'
          : 'Bring your tasks and thoughts together. One small step at a time.'
      }
      title={register ? 'Create your account.' : 'Welcome back.'}
    >
      {config?.mode === 'mock' && (
        <Card style={{ backgroundColor: c.soft, borderColor: c.border, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <AppIcon name="device" size={18} color={c.ink} />
            <Txt size={12} muted style={{ flex: 1 }}>
              Local development mode · Data stays on this device. Verification and reset code:
              123456.
            </Txt>
          </View>
        </Card>
      )}

      {!register && ['verified', 'reset'].includes(params.notice ?? '') && (
        <View accessibilityLiveRegion="polite">
          <Txt color={c.success} size={14}>
            {params.notice === 'verified'
              ? 'Email verified. You can now sign in.'
              : 'Password updated. Sign in with your new password.'}
          </Txt>
        </View>
      )}

      <View style={{ gap: spacing.lg }}>
        {register && (
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <Field
                label="Your name"
                ref={field.ref}
                placeholder="Alex Rivera"
                autoComplete="name"
                editable={!isSubmitting}
                returnKeyType="next"
                onSubmitEditing={() => setFocus('email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.name?.message}
              />
            )}
          />
        )}

        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <Field
              label="Email address"
              ref={field.ref}
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              editable={!isSubmitting}
              returnKeyType="next"
              onSubmitEditing={() => setFocus('password')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <Field
              label="Password"
              ref={field.ref}
              placeholder={register ? 'At least 8 characters' : 'Enter your password'}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoComplete={register ? 'new-password' : 'current-password'}
              editable={!isSubmitting}
              returnKeyType="done"
              onSubmitEditing={() => {
                void submit();
              }}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password?.message}
              labelAction={
                !register && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Forgot password?"
                    disabled={isSubmitting}
                    onPress={() =>
                      router.push({
                        pathname: '/(auth)/forgot-password',
                        params: { email: getValues('email') },
                      })
                    }
                    style={({ pressed }) => ({
                      minHeight: layout.minTouchTarget,
                      justifyContent: 'center',
                      opacity: isSubmitting ? 0.52 : pressed ? 0.7 : 1,
                    })}
                  >
                    <Txt color={c.primary} size={12} weight="600">
                      Forgot password?
                    </Txt>
                  </Pressable>
                )
              }
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                  accessibilityState={{ checked: visible, disabled: isSubmitting }}
                  disabled={isSubmitting}
                  onPress={() => setVisible((v) => !v)}
                  style={{
                    minWidth: layout.minTouchTarget,
                    minHeight: layout.minTouchTarget,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppIcon name={visible ? 'eyeOff' : 'eye'} size={19} color={c.muted} />
                </Pressable>
              }
            />
          )}
        />

        {register && (
          <Txt muted size={12}>
            Use at least 8 characters with uppercase, lowercase, and a number.
          </Txt>
        )}

        {error && <ErrorBox message={error} />}

        <Button
          title={register ? 'Create account' : 'Sign in'}
          busy={isSubmitting}
          onPress={submit}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={register ? 'Sign in' : 'Create an account'}
        disabled={isSubmitting}
        onPress={() => router.replace(register ? '/(auth)/login' : '/(auth)/register')}
        style={({ pressed }) => ({
          minHeight: 48,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Txt muted size={14}>
          {register ? 'Already have an account? ' : 'New to TaskNote? '}
          <Txt color={c.primary} size={14} weight="700">
            {register ? 'Sign in' : 'Create an account'}
          </Txt>
        </Txt>
      </Pressable>
    </AuthScreen>
  );
}
