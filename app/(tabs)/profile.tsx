import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { deleteMe, updateMe } from '@/src/api/me';
import { parseApiError } from '@/src/api/parseApiError';
import { Button, Screen, Text, TextField, useToast } from '@/src/components/ui';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/src/config';
import { useAuth } from '@/src/contexts/AuthContext';
import { FormError } from '@/src/contexts/authForm';
import { useTheme, type ThemeMode } from '@/src/theme';
import { space } from '@/src/theme/tokens';

const MODES: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: 'System' },
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
];

function ThemePicker() {
  const { mode, setMode } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="title">Appearance</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {MODES.map((m) => (
          <View key={m.mode} style={{ flex: 1 }} accessibilityState={{ selected: mode === m.mode }}>
            <Button
              title={m.label}
              variant={mode === m.mode ? 'primary' : 'secondary'}
              testID={`profile-theme-${m.mode}`}
              onPress={() => setMode(m.mode)}
              fullWidth
              style={{ paddingHorizontal: space.sm }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Profile() {
  const { status, user, isAdmin, signOut, refreshUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (status === 'authed' && !user) refreshUser().catch(() => {});
  }, [status, user, refreshUser]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
    }
  }, [user]);

  if (status !== 'authed') {
    return (
      <Screen scroll padded testID="profile-screen">
        <View style={{ gap: space.lg }}>
          <Text variant="display" displaySize={2}>Profile</Text>
          {status === 'guest' ? (
            <>
              <Text color="muted">Log in to manage your account.</Text>
              <Button
                title="Log in"
                testID="profile-login"
                onPress={() => router.push(`/login?returnTo=${encodeURIComponent('/(tabs)/profile')}` as never)}
                fullWidth
              />
            </>
          ) : null}
          <ThemePicker />
        </View>
      </Screen>
    );
  }

  const save = async () => {
    const n = name.trim();
    const p = phone.trim();
    const next: typeof errors = {};
    if (n.length < 1 || n.length > 100) next.name = 'Enter your name (up to 100 characters)';
    if (p.length < 7 || p.length > 20) next.phone = 'Phone must be 7 to 20 characters';
    setErrors(next);
    setError(null);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await updateMe({ name: n, phone: p });
      await refreshUser();
      toast.show('Profile updated', 'success');
    } catch (e) {
      setError(parseApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete account', 'This permanently deletes your account. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setError(null);
          setDeleting(true);
          try {
            await deleteMe();
            await signOut();
            toast.show('Account deleted', 'info');
          } catch (e) {
            setError(parseApiError(e));
            setDeleting(false);
          }
        },
      },
    ]);

  const link = (label: string, url: string, testID: string) => (
    <Pressable testID={testID} accessibilityRole="link" onPress={() => void Linking.openURL(url)} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text color="accentText" weight="semibold">{label}</Text>
    </Pressable>
  );

  return (
    <Screen scroll padded testID="profile-screen">
      <View style={{ gap: space.lg, paddingBottom: space.xl }}>
        <Text variant="display" displaySize={2}>Profile</Text>
        {user ? <Text color="muted">{user.email}</Text> : null}
        <TextField label="Name" testID="profile-name" value={name} onChangeText={setName} error={errors.name} maxLength={100} />
        <TextField label="Phone" testID="profile-phone" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" maxLength={20} />
        <FormError message={error} testID="profile-error" />
        <Button title="Save changes" testID="profile-save" onPress={save} loading={saving} fullWidth />
        <ThemePicker />
        {isAdmin ? (
          <Button title="Admin" variant="secondary" testID="profile-admin" onPress={() => router.push('/admin' as never)} fullWidth />
        ) : null}
        <View>
          <Text variant="title">Support</Text>
          {link(SUPPORT_EMAIL, `mailto:${SUPPORT_EMAIL}`, 'profile-support-email')}
          {link(SUPPORT_PHONE, `tel:${SUPPORT_PHONE.replace(/\s/g, '')}`, 'profile-support-phone')}
        </View>
        <Button
          title="Sign out"
          variant="secondary"
          testID="profile-signout"
          onPress={() => void signOut({ confirm: true })}
          fullWidth
        />
        <Button title="Delete account" variant="danger" testID="profile-delete" onPress={confirmDelete} loading={deleting} fullWidth />
      </View>
    </Screen>
  );
}
