import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { Screen, Heading, Field, Button, ErrorBox, Txt, Card } from '../../components/ui';
import { useApp } from '../../hooks/use-app';

export default function Forgot() {
  const { auth, config, colors: c } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (!sent) {
        await auth!.forgot(email);
        setSent(true);
      } else {
        if (!/^\d{6}$/.test(code)) throw Error('Enter the six-digit reset code.');
        await auth!.reset(email, code, password);
        router.replace('/(auth)/login');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Heading
        title="Reset password"
        subtitle={
          sent
            ? 'Enter the 6-digit code from your email and choose a new password.'
            : 'We will send a password reset code to your email address.'
        }
        back
      />
      {config?.mode === 'mock' && (
        <Card style={{ backgroundColor: c.soft, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <AppIcon name="key" size={17} color={c.ink} />
            <Txt size={13} muted>
              Local development: no email is sent. Reset code: 123456
            </Txt>
          </View>
        </Card>
      )}
      <Card style={{ gap: 14 }}>
        <Field
          label="Email address"
          icon="mail"
          value={email}
          onChangeText={setEmail}
          editable={!sent}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {sent && (
          <>
            <Field
              label="Reset code"
              icon="shield"
              placeholder="000000"
              value={code}
              onChangeText={setCode}
              maxLength={6}
              keyboardType="number-pad"
            />
            <Field
              label="New password"
              icon="lock"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!visible}
              autoCapitalize="none"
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
            <Txt muted size={12}>
              Use at least 8 characters with uppercase, lowercase, and a number.
            </Txt>
          </>
        )}
        {error && <ErrorBox message={error} />}
        <Button title={sent ? 'Reset password' : 'Send reset code'} busy={busy} onPress={submit} />
      </Card>
    </Screen>
  );
}
