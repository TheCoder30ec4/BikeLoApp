import React, { useEffect, useState } from 'react';
import { Button, Sheet, TextField, useToast } from '@/src/components/ui';
import { parseApiError } from '@/src/api/parseApiError';
import { createUser, updateUser } from '@/src/api/users';
import type { Role, User, UserStatus } from '@/src/api/types';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UserFormSheetProps {
  visible: boolean;
  /** Present = edit (name/phone only); null = create. */
  user: User | null;
  onClose(): void;
  onSaved(): void;
}

export function UserFormSheet({ visible, user, onClose, onSaved }: UserFormSheetProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [status, setStatus] = useState<UserStatus>('active');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setEmail('');
    setPassword('');
    setRole('user');
    setStatus('active');
    setErrors({});
  }, [visible, user]);

  const submit = async () => {
    const n = name.trim();
    const p = phone.trim();
    const e: Record<string, string> = {};
    if (n.length < 1 || n.length > 100) e.name = 'Name must be 1-100 characters';
    if (p.length < 7 || p.length > 20) e.phone = 'Phone must be 7-20 characters';
    if (!user) {
      if (!EMAIL.test(email.trim())) e.email = 'Enter a valid email';
      if (password.length < 8 || password.length > 72) e.password = 'Password must be 8-72 characters';
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      if (user) await updateUser(user.id, { name: n, phone: p });
      else await createUser({ name: n, email: email.trim(), password, phone: p, role, status });
      toast.show(user ? 'User updated' : 'User created', 'success');
      onSaved();
    } catch (err) {
      toast.show(parseApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={user ? 'Edit user' : 'Add user'} testID="user-form">
      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} testID="user-form-name" />
      {user ? null : (
        <>
          <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={errors.email} testID="user-form-email" />
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry secureToggle error={errors.password} testID="user-form-password" />
        </>
      )}
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={errors.phone} testID="user-form-phone" />
      {user ? null : (
        <>
          <Button variant="secondary" title={`Role: ${role}`} onPress={() => setRole(role === 'admin' ? 'user' : 'admin')} testID="user-form-role" />
          <Button variant="secondary" title={`Status: ${status}`} onPress={() => setStatus(status === 'active' ? 'inactive' : 'active')} testID="user-form-status" />
        </>
      )}
      <Button title={user ? 'Save' : 'Create user'} onPress={() => void submit()} loading={saving} testID="user-form-submit" />
    </Sheet>
  );
}
