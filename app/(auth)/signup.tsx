import { useState } from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { signup } from '@/src/api/auth';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, Text, TextField } from '@/src/components/ui';
import { AuthScreen, EMAIL_RE, FormError } from '@/src/contexts/authForm';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'phone', string>>;

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const b = { name: name.trim(), email: email.trim(), password, phone: phone.trim() };
    const next: Errors = {};
    if (b.name.length < 1 || b.name.length > 100) next.name = 'Enter your name (up to 100 characters)';
    if (!EMAIL_RE.test(b.email)) next.email = 'Enter a valid email';
    if (b.password.length < 8 || b.password.length > 72) next.password = 'Password must be 8 to 72 characters';
    if (b.phone.length < 7 || b.phone.length > 20) next.phone = 'Phone must be 7 to 20 characters';
    setErrors(next);
    setError(null);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await signup(b);
      router.replace(`/verify-otp?email=${encodeURIComponent(b.email)}` as never);
    } catch (e) {
      setError(parseApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Create account" subtitle="We will email you a code to verify it.">
      <TextField label="Name" testID="signup-name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" textContentType="name" maxLength={100} />
      <TextField label="Email" testID="signup-email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <TextField label="Password" testID="signup-password" value={password} onChangeText={setPassword} error={errors.password} hint="8 to 72 characters" secureToggle autoCapitalize="none" textContentType="newPassword" maxLength={72} />
      <TextField label="Phone" testID="signup-phone" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20} />
      <FormError message={error} testID="signup-error" />
      <Button title="Sign up" testID="signup-submit" onPress={submit} loading={busy} fullWidth />
      <Pressable testID="signup-to-login" accessibilityRole="link" onPress={() => router.replace('/login' as never)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text>
          Already have an account? <Text color="accentText" weight="semibold">Log in</Text>
        </Text>
      </Pressable>
    </AuthScreen>
  );
}
