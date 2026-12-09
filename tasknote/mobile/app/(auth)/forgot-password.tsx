import { useState } from 'react';
import { router } from 'expo-router';
import { Screen, Heading, Field, Button, ErrorBox, Txt } from '../../components/ui';
import { useApp } from '../../hooks/use-app';
export default function Forgot() {
  const { auth, config } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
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
        title="A fresh start"
        subtitle={
          sent
            ? 'Enter your reset code and a new password.'
            : 'We’ll send a reset code to your email.'
        }
        back
      />
      {config?.mode === 'mock' && (
        <Txt muted>Local development: no email is sent. Reset code: 123456</Txt>
      )}
      <Field
        label="Email address"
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
            value={code}
            onChangeText={setCode}
            maxLength={6}
            keyboardType="number-pad"
          />
          <Field
            label="New password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <Txt muted size={12}>
            At least 8 characters with uppercase, lowercase and a number.
          </Txt>
        </>
      )}
      {error && <ErrorBox message={error} />}
      <Button title={sent ? 'Reset password' : 'Send reset code'} busy={busy} onPress={submit} />
    </Screen>
  );
}
