import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { AppIcon } from '../../components/app-icon';
import { Button, Txt, ErrorBox, Card } from '../../components/ui';
import { AuthScreen, AuthField as Field, AuthButton } from '../../components/auth-screen';
import { useApp } from '../../hooks/use-app';
import { useCodeRequest } from '../../hooks/use-code-request';
import { email as emailSchema } from '../../services/validation';
import { spacing, useLayout } from '../../theme/tokens';

export default function Verify() {
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const request = useCodeRequest();
  const layout = useLayout();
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
      router.replace({
        pathname: '/(auth)/login',
        params: { email: email.trim(), notice: 'verified' },
      });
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
        setNotice(
          config?.mode === 'mock'
            ? 'Development code is ready: 123456. No email is sent in local mode.'
            : 'A new verification code was requested. Check your inbox and spam folder.',
        );
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <AuthScreen
      hero={"One last step.\nThen you're in."}
      subtitle="Verify your email to make this little space yours."
      title="Check your inbox"
      icon="mail"
    >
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
      <View style={{ gap: spacing.lg }}>
        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          editable={!busy && !request.busy}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Verification code"
          code
          placeholder="000000"
          value={code}
          onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          maxLength={6}
          editable={!busy && !request.busy}
          autoComplete="one-time-code"
          onSubmitEditing={verify}
          returnKeyType="done"
        />
        <Txt muted size={12}>
          Enter the 6-digit code sent to your email.
        </Txt>
        {error && <ErrorBox message={error} />}
        {!!notice && (
          <View accessibilityLiveRegion="polite">
            <Txt size={13} color={c.success}>
              {notice}
            </Txt>
          </View>
        )}
        <AuthButton title="Verify email" busy={busy} disabled={request.busy} onPress={verify} />
        <Txt muted size={12} style={{ textAlign: 'center' }}>
          Didn't receive a code? Check your spam folder.
        </Txt>
        <Button
          title={request.seconds ? `Resend code in ${request.seconds}s` : 'Resend code'}
          secondary
          busy={request.busy}
          disabled={busy || request.seconds > 0}
          onPress={resend}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
          disabled={busy || request.busy}
          onPress={() =>
            router.replace({ pathname: '/(auth)/login', params: { email: email.trim() } })
          }
          style={({ pressed }) => ({
            minHeight: layout.minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            opacity: busy || request.busy ? 0.52 : pressed ? 0.7 : 1,
          })}
        >
          <View accessible={false} importantForAccessibility="no-hide-descendants">
            <AppIcon name="chevronLeft" size={16} color={c.muted} />
          </View>
          <Txt muted size={13}>
            Back to sign in
          </Txt>
        </Pressable>
      </View>
    </AuthScreen>
  );
}
