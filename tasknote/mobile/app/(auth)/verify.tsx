import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen, Heading, Field, Button, Txt, ErrorBox } from '../../components/ui';
import { useApp } from '../../hooks/use-app';
export default function Verify() {
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { auth, config } = useApp();
  async function verify() {
    setBusy(true);
    setError('');
    try {
      if (!/^\d{6}$/.test(code)) throw Error('Enter the six-digit verification code.');
      await auth!.verify(email, code);
      router.replace('/(auth)/login');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Heading
        title="Check your inbox"
        subtitle="Verify your email to finish creating your account."
        back
      />
      {config?.mode === 'mock' && <Txt muted>Development verification code: 123456</Txt>}
      <Field
        label="Email address"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Field
        label="Verification code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={6}
      />
      {error && <ErrorBox message={error} />}
      <Button title="Verify email" busy={busy} onPress={verify} />
    </Screen>
  );
}
