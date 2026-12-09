import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { Screen, Heading, Field, Button, ErrorBox, Txt, Card } from '../../components/ui';
import { useApp } from '../../hooks/use-app';
import { useCodeRequest } from '../../hooks/use-code-request';
import { email as emailSchema, password as passwordSchema } from '../../services/validation';

export default function Forgot() {
  const { auth, config, colors: c } = useApp();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const request = useCodeRequest();

  async function submit() {
    if (busy || request.busy || (!sent && request.seconds > 0)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (!emailSchema.safeParse(email).success) throw Error('Enter a valid email address.');
      if (!sent) {
        if (!(await request.send(() => auth!.forgot(email)))) return;
        setSent(true);
      } else {
        if (!/^\d{6}$/.test(code)) throw Error('Enter the six-digit reset code.');
        const validPassword = passwordSchema.safeParse(password);
        if (!validPassword.success) throw Error(validPassword.error.issues[0].message);
        await auth!.reset(email, code, password);
        router.replace({ pathname: '/(auth)/login', params: { email: email.trim(), notice: 'reset' } });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy || request.busy || request.seconds) return;
    setError('');
    setNotice('');
    try {
      if (await request.send(() => auth!.forgot(email))) {
        setCode('');
        setNotice(config?.mode === 'mock'
          ? 'Development reset code is ready: 123456.'
          : 'If this account is eligible, a new reset code will be sent. Check your inbox and spam folder.');
      }
    } catch (e) {
      setError((e as Error).message);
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
          editable={!sent && !busy && !request.busy}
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
              autoComplete="one-time-code"
              editable={!busy && !request.busy}
            />
            <Field
              label="New password"
              icon="lock"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!busy && !request.busy}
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
        {!!notice && <View accessibilityLiveRegion="polite"><Txt size={13} color={c.success}>{notice}</Txt></View>}
        <Button title={sent ? 'Reset password' : 'Send reset code'} busy={busy}
          disabled={request.busy || (!sent && request.seconds > 0)} onPress={submit} />
        {sent && (
          <>
            <Button title={request.seconds ? `Resend code in ${request.seconds}s` : 'Resend reset code'}
              secondary busy={request.busy} disabled={busy || request.seconds > 0} onPress={resend} />
            <Button title="Use a different email" secondary disabled={busy || request.busy}
              onPress={() => { setSent(false); setCode(''); setPassword(''); setError(''); setNotice(''); }} />
          </>
        )}
      </Card>
    </Screen>
  );
}
