import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { Screen, Heading, Field, Button, Txt, ErrorBox, Card } from '../../components/ui';
import { useApp } from '../../hooks/use-app';

export default function Verify() {
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { auth, config, colors: c } = useApp();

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
        subtitle="Enter the 6-digit code sent to your email to activate your account."
        back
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
        />
        {error && <ErrorBox message={error} />}
        <Button title="Verify email" busy={busy} onPress={verify} />
      </Card>
    </Screen>
  );
}
