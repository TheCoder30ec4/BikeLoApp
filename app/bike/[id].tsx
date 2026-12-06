import React, { useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, EmptyState, ErrorFallback, PriceText, Screen, Text, useToast } from '@/src/components/ui';
import { ImagePager } from '@/src/components/catalog/detail/ImagePager';
import { LeadSheet } from '@/src/components/catalog/detail/LeadSheet';
import { SpecGrid } from '@/src/components/catalog/detail/SpecGrid';
import { useAuth } from '@/src/contexts/AuthContext';
import { ApiError } from '@/src/api/client';
import { deleteBike, getBike } from '@/src/api/bikes';
import { getMe } from '@/src/api/me';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme';

export default function BikeDetailScreen() {
  const raw = useLocalSearchParams<{ id?: string | string[] }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const { user, isAdmin, requireAuth } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [sheet, setSheet] = useState(false);

  const bike = useQuery({ queryKey: qk.bike(id ?? ''), queryFn: () => getBike(id as string), enabled: !!id });
  const me = useQuery({ queryKey: qk.me, queryFn: getMe, enabled: !!user });
  const del = useMutation({
    mutationFn: () => deleteBike(id as string),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.bikes });
      router.back();
    },
    onError: (e) => toast.show(parseApiError(e), 'error'),
  });

  if (bike.isLoading) {
    return (
      <Screen testID="screen-loading">
        <ActivityIndicator />
      </Screen>
    );
  }
  if (bike.error instanceof ApiError && bike.error.status === 404) {
    return (
      <Screen>
        <EmptyState title="This bike is no longer available" actionLabel="Go back" onAction={() => router.back()} />
      </Screen>
    );
  }
  if (bike.error || !bike.data) {
    return (
      <Screen>
        <ErrorFallback error={bike.error} retry={() => bike.refetch()} />
      </Screen>
    );
  }

  const b = bike.data;
  const title = `${b.make} ${b.model_name}`;
  const onBook = () => {
    if (!user) {
      requireAuth(`/bike/${id}`);
      return;
    }
    setSheet(true);
  };
  const confirmDelete = () =>
    Alert.alert('Delete bike', `Delete ${title}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate() },
    ]);

  return (
    <Screen scroll padded={false} testID="bike-detail">
      <ImagePager testID="bike-detail-image" label={title} urls={(b.images ?? []).map((i) => i.url)} />
      <View style={{ padding: space.lg, gap: space.lg }}>
        <Text variant="title" testID="bike-detail-title">
          {title}
        </Text>
        <PriceText rupees={b.price} size="lg" testID="bike-detail-price" />
        <SpecGrid
          testID="bike-detail-specs"
          specs={[
            { label: 'Year', value: String(b.year) },
            { label: 'Kilometres', value: `${b.km_driven.toLocaleString('en-IN')} km` },
            { label: 'Ownership', value: String(b.ownership) },
            { label: 'Insurance', value: b.insurance ? 'Yes' : 'No' },
            { label: 'Condition', value: b.is_new ? 'New' : 'Used' },
          ]}
        />
        {b.description ? <Text testID="bike-detail-description">{b.description}</Text> : null}
        <Button
          testID="book-button"
          title="Book now"
          onPress={onBook}
          loading={!!user && me.isLoading}
          disabled={!!user && me.isLoading}
          fullWidth
        />
        {isAdmin ? (
          <View style={{ gap: space.sm }}>
            <Button testID="admin-edit" title="Edit" variant="secondary" onPress={() => router.push(`/admin/bike-form?id=${id}`)} fullWidth />
            <Button testID="admin-delete" title="Delete" variant="danger" onPress={confirmDelete} loading={del.isPending} fullWidth />
          </View>
        ) : null}
      </View>
      <LeadSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        target={{ bike_id: b.id }}
        initialName={me.data?.name}
        initialPhone={me.data?.phone}
      />
    </Screen>
  );
}
