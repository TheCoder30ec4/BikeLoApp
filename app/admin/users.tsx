import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, ErrorFallback, EmptyState, Screen, Text, useToast } from '@/src/components/ui';
import { UserRow } from '@/src/components/admin/users/UserRow';
import { UserFormSheet } from '@/src/components/admin/users/UserFormSheet';
import { useAuth } from '@/src/contexts/AuthContext';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { deleteUser, listUsers, updateUser } from '@/src/api/users';
import type { AdminUserUpdateBody, User } from '@/src/api/types';
import { space } from '@/src/theme/tokens';

export default function AdminUsersScreen() {
  const qc = useQueryClient();
  const toast = useToast();
  const { user: me } = useAuth();
  const q = useQuery({ queryKey: qk.users, queryFn: listUsers });
  const [sheet, setSheet] = useState<{ open: boolean; user: User | null }>({ open: false, user: null });

  const onError = (e: unknown) => toast.show(parseApiError(e), 'error');
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: number; body: AdminUserUpdateBody }) => updateUser(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users }),
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.users }),
        qc.invalidateQueries({ queryKey: ['sellListings'] }),
        qc.invalidateQueries({ queryKey: ['insurance'] }),
      ]),
    onError,
  });

  const confirmDelete = (u: User) =>
    Alert.alert(
      'Delete user',
      `Delete ${u.name}? Their submissions (sell listings and insurance requests) are deleted too. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(u.id) },
      ],
    );

  const close = () => setSheet({ open: false, user: null });
  const busy = patch.isPending || remove.isPending;

  return (
    <Screen edges={[]} testID="admin-users">
      <Text variant="display" displaySize={3} style={{ paddingHorizontal: space.lg }}>Users</Text>
      <Button title="Add user" onPress={() => setSheet({ open: true, user: null })} testID="user-add" style={{ margin: space.lg }} />
      {q.isPending ? (
        <ActivityIndicator testID="screen-loading" />
      ) : q.isError ? (
        <ErrorFallback error={q.error} retry={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <EmptyState title="No users" testID="empty-state" />
      ) : (
        <FlatList
          testID="admin-users-list"
          data={q.data}
          keyExtractor={(u) => String(u.id)}
          refreshing={q.isRefetching}
          onRefresh={() => void q.refetch()}
          contentContainerStyle={{ padding: space.lg, gap: space.md }}
          renderItem={({ item, index }) => (
            <UserRow
              user={item}
              index={index}
              isSelf={me?.id === item.id}
              busy={busy}
              onEdit={() => setSheet({ open: true, user: item })}
              onToggleRole={() => patch.mutate({ id: item.id, body: { role: item.role === 'admin' ? 'user' : 'admin' } })}
              onToggleStatus={() => patch.mutate({ id: item.id, body: { status: item.status === 'active' ? 'inactive' : 'active' } })}
              onDelete={() => confirmDelete(item)}
            />
          )}
        />
      )}
      <UserFormSheet
        visible={sheet.open}
        user={sheet.user}
        onClose={close}
        onSaved={() => {
          close();
          void qc.invalidateQueries({ queryKey: qk.users });
        }}
      />
    </Screen>
  );
}
