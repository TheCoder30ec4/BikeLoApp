import { useState } from 'react';
import { router } from 'expo-router';
import { forgotPassword } from '@/src/api/auth';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, TextField, useToast } from '@/src/components/ui';
import { AuthScreen, EMAIL_RE, FormError } from '@/src/contexts/authForm';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = email.trim();
    if (!EMAIL_RE.test(e)) {
      setError('Enter a valid email');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await forgotPassword(e);
      toast.show('If that email exists, a code is on its way', 'info');
      router.push(`/reset-password?email=${encodeURIComponent(e)}` as never);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Forgot password" subtitle="We will email you a reset code.">
      <TextField label="Email" testID="forgot-email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <FormError message={error} testID="forgot-error" />
      <Button title="Send code" testID="forgot-submit" onPress={submit} loading={busy} fullWidth />
    </AuthScreen>
  );
}
