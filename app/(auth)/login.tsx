import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ApiError } from '@/src/api/client';
import { resendOtp } from '@/src/api/auth';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, Text, TextField } from '@/src/components/ui';
import { SUPPORT_EMAIL } from '@/src/config';
import { useAuth } from '@/src/contexts/AuthContext';
import { returnToQuery, safeReturnTo } from '@/src/contexts/returnTo';
import { AuthScreen, EMAIL_RE, FormError } from '@/src/contexts/authForm';
import { Pressable } from 'react-native';

export default function Login() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { signIn, status } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'authed' && !busy) router.replace(safeReturnTo(returnTo) as never);
  }, [status, busy, returnTo]);

  const submit = async () => {
    const e = email.trim();
    if (!EMAIL_RE.test(e) || !password) {
      setError('Enter your email and password');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await signIn(e, password);
      router.replace(safeReturnTo(returnTo) as never);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        if (/not verified/i.test(err.detail)) {
          try {
            await resendOtp(e);
          } catch {
            // the verify screen offers a resend after the cooldown
          }
          router.replace(`/verify-otp?email=${encodeURIComponent(e)}${returnToQuery(returnTo, '&')}` as never);
          return;
        }
        if (/inactive/i.test(err.detail)) {
          setError(`Account is inactive. Contact ${SUPPORT_EMAIL}`);
          return;
        }
      }
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Log in" subtitle="Welcome back.">
      <TextField
        label="Email"
        testID="login-email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
      />
      <TextField
        label="Password"
        testID="login-password"
        value={password}
        onChangeText={setPassword}
        secureToggle
        autoCapitalize="none"
        textContentType="password"
        autoComplete="password"
        onSubmitEditing={submit}
      />
      <FormError message={error} testID="login-error" />
      <Button title="Log in" testID="login-submit" onPress={submit} loading={busy} fullWidth />
      <Pressable testID="login-to-forgot" accessibilityRole="link" onPress={() => router.push('/forgot-password' as never)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text color="accentText" weight="semibold">Forgot password?</Text>
      </Pressable>
      <Pressable testID="login-to-signup" accessibilityRole="link" onPress={() => router.push('/signup' as never)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text>
          New here? <Text color="accentText" weight="semibold">Create an account</Text>
        </Text>
      </Pressable>
    </AuthScreen>
  );
}
