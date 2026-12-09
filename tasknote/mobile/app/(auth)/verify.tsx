import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { Screen, Heading, Field, Button, Txt, ErrorBox, Card } from '../../components/ui';
import { useApp } from '../../hooks/use-app';
import { useCodeRequest } from '../../hooks/use-code-request';
import { email as emailSchema } from '../../services/validation';

export default function Verify() {
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const request = useCodeRequest();
  const { auth, config, colors: c } = useApp();

  async function verify() {
    if (busy || request.busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (!emailSchema.safeParse(email).success) throw Error('Enter a valid email address.');
      if (!/^\d{6}$/.test(code)) throw Error('Enter the six-digit verification code.');
      await auth!.verify(email, code);
      router.replace({ pathname: '/(auth)/login', params: { email: email.trim(), notice: 'verified' } });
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
      if (!emailSchema.safeParse(email).success) throw Error('Enter a valid email address.');
      if (await request.send(() => auth!.resend(email))) {
        setCode('');
        setNotice(config?.mode === 'mock'
          ? 'Development code is ready: 123456. No email is sent in local mode.'
          : 'A new verification code was requested. Check your inbox and spam folder.');
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Screen>
      <Heading
        title="Check your inbox"
        subtitle="Enter the 6-digit code sent to your email to activate your account."
      />
      {config?.mode === 'mock' && (
        <Card style={{ backgroundColor: c.soft, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <AppIcon name="key" size={17} color={c.ink} />
            <Txt size={13} muted>
              Development verification code: 123456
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
          editable={!busy && !request.busy}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Field
          label="Verification code"
          icon="shield"
          placeholder="000000"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          editable={!busy && !request.busy}
          autoComplete="one-time-code"
        />
        {error && <ErrorBox message={error} />}
        {!!notice && <View accessibilityLiveRegion="polite"><Txt size={13} color={c.success}>{notice}</Txt></View>}
        <Button title="Verify email" busy={busy} disabled={request.busy} onPress={verify} />
        <Button
          title={request.seconds ? `Resend code in ${request.seconds}s` : 'Resend code'}
          secondary
          busy={request.busy}
          disabled={busy || request.seconds > 0}
          onPress={resend}
        />
        <Button title="Back to sign in" secondary disabled={busy || request.busy}
          onPress={() => router.replace({ pathname: '/(auth)/login', params: { email: email.trim() } })} />
      </Card>
    </Screen>
  );
}
