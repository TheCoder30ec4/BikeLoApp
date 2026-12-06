import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, EmptyState, ErrorFallback, Screen, useToast } from '@/src/components/ui';
import { PartRow } from '@/src/components/admin/parts/PartRow';
import { deletePart, listParts } from '@/src/api/parts';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme/tokens';
import type { SparePart } from '@/src/api/types';

export default function AdminPartsScreen() {
  const qc = useQueryClient();
  const toast = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const q = useQuery({ queryKey: qk.parts, queryFn: listParts });
  const del = useMutation({
    mutationFn: (id: string) => deletePart(id),
    onMutate: (id) => setPendingId(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: qk.part(id) });
      qc.invalidateQueries({ queryKey: qk.parts });
      toast.show('Part deleted', 'success');
    },
    onError: (e) => toast.show(parseApiError(e), 'error'),
    onSettled: () => setPendingId(null),
  });
  const confirmDelete = (p: SparePart) =>
    Alert.alert('Delete part', `Delete ${p.name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate(p.id) },
    ]);
  const add = () => router.push('/admin/part-form');

  if (q.isLoading) {
    return (
      <Screen testID="screen-loading">
        <ActivityIndicator />
      </Screen>
    );
  }
  if (q.error || !q.data) {
    return (
      <Screen>
        <ErrorFallback error={q.error} retry={() => q.refetch()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ paddingBottom: space.md }}>
        <Button testID="admin-part-add" title="Add part" onPress={add} fullWidth />
      </View>
      <FlatList
        testID="admin-parts-list"
        data={q.data}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ gap: space.sm, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} />}
        ListEmptyComponent={<EmptyState title="No parts yet" actionLabel="Add part" onAction={add} />}
        renderItem={({ item, index }) => (
          <PartRow
            part={item}
            index={index}
            deleting={pendingId === item.id}
            onOpen={() => router.push(`/admin/part-form?id=${item.id}`)}
            onDelete={() => confirmDelete(item)}
          />
        )}
      />
    </Screen>
  );
}
