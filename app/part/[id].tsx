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
import { deletePart, getPart } from '@/src/api/parts';
import { getMe } from '@/src/api/me';
import { parseApiError } from '@/src/api/parseApiError';
import { qk } from '@/src/api/queryKeys';
import { space } from '@/src/theme';

export default function PartDetailScreen() {
  const raw = useLocalSearchParams<{ id?: string | string[] }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const { user, isAdmin, requireAuth } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [sheet, setSheet] = useState(false);

  const part = useQuery({ queryKey: qk.part(id ?? ''), queryFn: () => getPart(id as string), enabled: !!id });
  const me = useQuery({ queryKey: qk.me, queryFn: getMe, enabled: !!user });
  const del = useMutation({
    mutationFn: () => deletePart(id as string),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.parts });
      router.back();
    },
    onError: (e) => toast.show(parseApiError(e), 'error'),
  });

  if (part.isLoading) {
    return (
      <Screen testID="screen-loading">
        <ActivityIndicator />
      </Screen>
    );
  }
  if (part.error instanceof ApiError && part.error.status === 404) {
    return (
      <Screen>
        <EmptyState title="This part is no longer available" actionLabel="Go back" onAction={() => router.back()} />
      </Screen>
    );
  }
  if (part.error || !part.data) {
    return (
      <Screen>
        <ErrorFallback error={part.error} retry={() => part.refetch()} />
      </Screen>
    );
  }

  const p = part.data;
  const specs = [
    p.brand ? { label: 'Brand', value: p.brand } : null,
    p.compatible_models ? { label: 'Compatible models', value: p.compatible_models } : null,
    p.condition ? { label: 'Condition', value: p.condition } : null,
  ].filter((s): s is { label: string; value: string } => !!s);
  const onEnquire = () => {
    if (!user) {
      requireAuth(`/part/${id}`);
      return;
    }
    setSheet(true);
  };
  const confirmDelete = () =>
    Alert.alert('Delete part', `Delete ${p.name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => del.mutate() },
    ]);

  return (
    <Screen scroll padded={false} testID="part-detail">
      <ImagePager testID="part-detail-image" label={p.name} urls={(p.images ?? []).map((i) => i.url)} />
      <View style={{ padding: space.lg, gap: space.lg }}>
        <Text variant="title" testID="part-detail-title">
          {p.name}
        </Text>
        <PriceText rupees={p.price} size="lg" testID="part-detail-price" />
        {specs.length ? <SpecGrid testID="part-detail-specs" specs={specs} /> : null}
        {p.description ? <Text testID="part-detail-description">{p.description}</Text> : null}
        <Button
          testID="enquire-button"
          title="Enquire now"
          onPress={onEnquire}
          loading={!!user && me.isLoading}
          disabled={!!user && me.isLoading}
          fullWidth
        />
        {isAdmin ? (
          <View style={{ gap: space.sm }}>
            <Button testID="admin-edit" title="Edit" variant="secondary" onPress={() => router.push(`/admin/part-form?id=${id}`)} fullWidth />
            <Button testID="admin-delete" title="Delete" variant="danger" onPress={confirmDelete} loading={del.isPending} fullWidth />
          </View>
        ) : null}
      </View>
      <LeadSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        target={{ part_id: p.id }}
        initialName={me.data?.name}
        initialPhone={me.data?.phone}
      />
    </Screen>
  );
}
