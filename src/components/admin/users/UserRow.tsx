import React from 'react';
import { View } from 'react-native';
import { Button, Text } from '@/src/components/ui';
import { space } from '@/src/theme/tokens';
import type { User } from '@/src/api/types';
import { Card } from '../shared/Card';

export interface UserRowProps {
  user: User;
  index: number;
  isSelf: boolean;
  busy: boolean;
  onEdit(): void;
  onToggleRole(): void;
  onToggleStatus(): void;
  onDelete(): void;
}

export function UserRow({ user, index, isSelf, busy, onEdit, onToggleRole, onToggleStatus, onDelete }: UserRowProps) {
  const active = user.status === 'active';
  return (
    <Card testID={`user-row-${index}`}>
      <Text weight="semibold">{user.name}</Text>
      <Text variant="small" color="muted">{user.email}</Text>
      <Text variant="small" color="muted">{user.phone}</Text>
      <Text variant="caption" color={active ? 'success' : 'danger'}>{`${user.role.toUpperCase()} | ${user.status.toUpperCase()}`}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        <Button variant="secondary" title="Edit" onPress={onEdit} disabled={busy} testID={`user-edit-${index}`} />
        <Button
          variant="secondary"
          title={user.role === 'admin' ? 'Make user' : 'Make admin'}
          onPress={onToggleRole}
          disabled={busy}
          testID={`user-role-${index}`}
        />
        <Button
          variant="secondary"
          title={active ? 'Revoke access' : 'Restore access'}
          onPress={onToggleStatus}
          disabled={busy}
          testID={`user-status-toggle-${index}`}
        />
        {isSelf ? null : <Button variant="danger" title="Delete" onPress={onDelete} disabled={busy} testID={`user-delete-${index}`} />}
      </View>
    </Card>
  );
}
