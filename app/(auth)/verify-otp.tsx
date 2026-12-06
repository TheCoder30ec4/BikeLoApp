import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { resendOtp, verifyOtp } from '@/src/api/auth';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, Text, TextField, useToast } from '@/src/components/ui';
import { returnToQuery } from '@/src/contexts/returnTo';
import { AuthScreen, FormError } from '@/src/contexts/authForm';

export const RESEND_COOLDOWN_S = 60;

export default function VerifyOtp() {
  const { email = '', returnTo } = useLocalSearchParams<{ email?: string; returnTo?: string }>();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_S);

  const cooling = cooldown > 0;
  useEffect(() => {
    if (!cooling) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooling]);

  const submit = async () => {
    const c = code.trim();
    if (c.length < 4 || c.length > 10) {
      setError('Enter the 4 to 10 character code from your email');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await verifyOtp(email, c);
      toast.show('Email verified. Please log in.', 'success');
      router.replace(`/login${returnToQuery(returnTo, '?')}` as never);
    } catch (e) {
      setError(parseApiError(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setResending(true);
    try {
      await resendOtp(email);
      setCooldown(RESEND_COOLDOWN_S);
      toast.show('A new code is on its way', 'success');
    } catch (e) {
      setError(parseApiError(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthScreen title="Verify email" subtitle={email ? `Enter the code we sent to ${email}.` : 'Enter the code we emailed you.'}>
      <TextField label="Code" testID="otp-input" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={10} autoComplete="one-time-code" textContentType="oneTimeCode" />
      <FormError message={error} testID="otp-error" />
      <Button title="Verify" testID="otp-submit" onPress={submit} loading={busy} fullWidth />
      <Button title="Resend code" variant="secondary" testID="otp-resend" onPress={resend} loading={resending} disabled={cooldown > 0} fullWidth />
      {cooldown > 0 ? (
        <Text testID="otp-resend-cooldown" color="muted" style={{ textAlign: 'center' }}>
          {`Resend code in ${cooldown}s`}
        </Text>
      ) : null}
    </AuthScreen>
  );
}
