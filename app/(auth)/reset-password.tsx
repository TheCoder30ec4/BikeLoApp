import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { resetPassword } from '@/src/api/auth';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, TextField, useToast } from '@/src/components/ui';
import { AuthScreen, FormError } from '@/src/contexts/authForm';

export default function ResetPassword() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const toast = useToast();
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const c = otp.trim();
    if (c.length < 4 || c.length > 10) return setError('Enter the 4 to 10 character code from your email');
    if (password.length < 8 || password.length > 72) return setError('Password must be 8 to 72 characters');
    setError(null);
    setBusy(true);
    try {
      await resetPassword({ email, 'verify-otp': c, new_password: password });
      toast.show('Password updated. Please log in.', 'success');
      router.replace('/login' as never);
    } catch (e) {
      setError(parseApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Reset password" subtitle={email ? `Enter the code sent to ${email}.` : undefined}>
      <TextField label="Code" testID="reset-otp" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={10} autoComplete="one-time-code" />
      <TextField label="New password" testID="reset-password" value={password} onChangeText={setPassword} hint="8 to 72 characters" secureToggle autoCapitalize="none" textContentType="newPassword" maxLength={72} />
      <FormError message={error} testID="reset-error" />
      <Button title="Reset password" testID="reset-submit" onPress={submit} loading={busy} fullWidth />
    </AuthScreen>
  );
}
