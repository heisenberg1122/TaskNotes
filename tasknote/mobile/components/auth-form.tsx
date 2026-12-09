import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { z } from 'zod';
import { Screen, Heading, Txt, Field, Button, ErrorBox, Card } from './ui';
import { loginSchema, registerSchema } from '../services/validation';
import { useApp } from '../hooks/use-app';
export function AuthForm({ register = false }: { register?: boolean }) {
  const { auth, login, config } = useApp();
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const schema = register ? registerSchema : loginSchema.extend({ name: z.string() });
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const submit = handleSubmit(async (v) => {
    setError('');
    try {
      if (register) {
        await auth!.register(v.name, v.email, v.password);
        router.push({ pathname: '/(auth)/verify', params: { email: v.email } });
      } else await login(v.email, v.password);
    } catch (e) {
      setError((e as Error).message);
    }
  });
  return (
    <Screen>
      <View style={{ paddingTop: 30, gap: 12 }}>
        <Txt size={16} bold>
          ◈ TaskNote
        </Txt>
        <Heading
          title={register ? 'Make room for clarity.' : 'Welcome back.'}
          subtitle={
            register
              ? 'Your tasks and thoughts, together.'
              : 'A fresh start for everything on your mind.'
          }
        />
      </View>
      {config?.mode === 'mock' && (
        <Card>
          <Txt size={12} muted>
            LOCAL DEVELOPMENT · Accounts and data stay on this device. Verification and reset code:
            123456.
          </Txt>
        </Card>
      )}
      {register && (
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Field
              label="Your name"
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
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoComplete={register ? 'new-password' : 'current-password'}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.password?.message}
          />
        )}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => setVisible((v) => !v)}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
        <Txt muted size={13}>
          {visible ? 'Hide password' : 'Show password'}
        </Txt>
      </Pressable>
      {register && (
        <Txt muted size={12}>
          At least 8 characters with uppercase, lowercase and a number.
        </Txt>
      )}
      {error && <ErrorBox message={error} />}
      <Button
        title={register ? 'Create account' : 'Sign in'}
        busy={isSubmitting}
        onPress={submit}
      />
      {!register && (
        <>
          <Button
            title="Forgot password?"
            secondary
            onPress={() => router.push('/(auth)/forgot-password')}
          />
          <Button title="Verify email" secondary onPress={() => router.push('/(auth)/verify')} />
        </>
      )}
      <Button
        title={register ? 'Already have an account? Sign in' : 'New here? Create an account'}
        secondary
        onPress={() => router.replace(register ? '/(auth)/login' : '/(auth)/register')}
      />
    </Screen>
  );
}
