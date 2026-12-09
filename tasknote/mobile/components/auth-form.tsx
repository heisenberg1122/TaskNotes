import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { AppIcon } from './app-icon';
import { Screen, Heading, Txt, Field, Button, ErrorBox, Card } from './ui';
import { loginSchema, registerSchema } from '../services/validation';
import { useApp } from '../hooks/use-app';
import { radius } from '../theme/tokens';

export function AuthForm({ register = false }: { register?: boolean }) {
  const { auth, login, config, colors: c, isDark } = useApp();
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const params = useLocalSearchParams<{ email?: string; notice?: string }>();
  const schema = register ? registerSchema : loginSchema.extend({ name: z.string() });
  const {
    control,
    handleSubmit,
    getValues,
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
    <Screen>
      <View style={{ paddingTop: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: c.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon
              name="check"
              size={22}
              color={c.onPrimary}
              weight="bold"
            />
          </View>
          <View>
            <Txt size={18} weight="700" style={{ letterSpacing: -0.3 }}>
              TaskNote
            </Txt>
            <Txt size={12} muted>
              Personal planner &amp; notes
            </Txt>
          </View>
        </View>

        <Heading
          title={register ? 'Make room for what matters.' : 'Welcome back.'}
          subtitle={
            register
              ? 'Your tasks, thoughts, and plans. All in one place.'
              : 'Make room for what matters. Sign in to continue.'
          }
        />
      </View>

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

      <Card style={{ gap: 14 }}>
        {register && (
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <Field
                label="Your name"
                icon="profile"
                placeholder="Alex Rivera"
                autoComplete="name"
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
              icon="mail"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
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
              icon="lock"
              placeholder={register ? 'At least 8 characters' : 'Enter your password'}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoComplete={register ? 'new-password' : 'current-password'}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password?.message}
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                  onPress={() => setVisible((v) => !v)}
                  style={{
                    minWidth: 40,
                    minHeight: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppIcon
                    name={visible ? 'eyeOff' : 'eye'}
                    size={19}
                    color={c.muted}
                  />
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

        {!register && (
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 2,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Forgot password?"
              disabled={isSubmitting}
              onPress={() => router.push({ pathname: '/(auth)/forgot-password', params: { email: getValues('email') } })}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Txt color={c.primary} size={13} weight="600">
                Forgot password?
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Verify email"
              disabled={isSubmitting}
              onPress={() => router.push({ pathname: '/(auth)/verify', params: { email: getValues('email') } })}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Txt muted size={13} weight="500">
                Verify email
              </Txt>
            </Pressable>
          </View>
        )}
      </Card>

      <Pressable
        accessibilityRole="button"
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
    </Screen>
  );
}
