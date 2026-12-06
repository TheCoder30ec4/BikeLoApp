import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteBike, listBikes } from '@/src/api/bikes';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import type { Bike } from '@/src/api/types';
import { Button, EmptyState, ErrorFallback, PriceText, RemoteImage, Screen, Text, useToast } from '@/src/components/ui';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';

export default function AdminBikesScreen() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const bikes = useQuery({ queryKey: qk.bikes, queryFn: listBikes });
  const del = useMutation({
    mutationFn: (id: string) => deleteBike(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: qk.bike(id) });
      qc.invalidateQueries({ queryKey: qk.bikes });
      toast.show('Bike deleted', 'success');
    },
    onError: (e) => toast.show(parseApiError(e), 'error'),
  });

  const confirmDelete = (b: Bike) =>
    Alert.alert('Delete bike', `Delete ${b.make} ${b.model_name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate(b.id) },
    ]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await bikes.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  if (bikes.isLoading) {
    return (
      <Screen testID="screen-loading">
        <ActivityIndicator />
      </Screen>
    );
  }
  if (bikes.error || !bikes.data) {
    return (
      <Screen>
        <ErrorFallback error={bikes.error} retry={() => bikes.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flex: 1, gap: space.md }}>
        <Button testID="admin-bike-add" title="Add bike" onPress={() => router.push('/admin/bike-form')} fullWidth />
        <FlatList
          testID="admin-bikes-list"
          data={bikes.data}
          keyExtractor={(b) => b.id}
          contentContainerStyle={{ gap: space.sm, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          ListEmptyComponent={<EmptyState title="No bikes yet" message="Add the first bike." />}
          renderItem={({ item, index }) => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.sm,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surface2,
              }}
            >
              <Pressable
                testID={`admin-bike-row-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.make} ${item.model_name}`}
                onPress={() => router.push(`/admin/bike-form?id=${item.id}`)}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}
              >
                <RemoteImage uri={item.images?.[0]?.url} style={{ width: 72, height: 54, borderRadius: radius.md }} />
                <View style={{ flex: 1 }}>
                  <Text weight="semibold" numberOfLines={1}>
                    {`${item.make} ${item.model_name}`}
                  </Text>
                  <PriceText rupees={item.price} size="sm" />
                </View>
              </Pressable>
              <Button
                testID={`admin-bike-delete-${index}`}
                title="Delete"
                variant="danger"
                onPress={() => confirmDelete(item)}
                disabled={del.isPending}
              />
            </View>
          )}
        />
      </View>
    </Screen>
  );
}
