import React from 'react';
import { ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { EmptyState, ErrorFallback, Screen } from '@/src/components/ui';
import { PartForm } from '@/src/components/admin/parts/PartForm';
import { ApiError } from '@/src/api/client';
import { getPart } from '@/src/api/parts';
import { qk } from '@/src/api/queryKeys';

export default function PartFormScreen() {
  const raw = useLocalSearchParams<{ id?: string | string[] }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const q = useQuery({ queryKey: qk.part(id ?? ''), queryFn: () => getPart(id as string), enabled: !!id });

  if (id && q.isLoading) {
    return (
      <Screen testID="screen-loading">
        <ActivityIndicator />
      </Screen>
    );
  }
  if (id && q.error instanceof ApiError && q.error.status === 404) {
    return (
      <Screen>
        <EmptyState title="This part is no longer available" actionLabel="Go back" onAction={() => router.back()} />
      </Screen>
    );
  }
  if (id && (q.error || !q.data)) {
    return (
      <Screen>
        <ErrorFallback error={q.error} retry={() => q.refetch()} />
      </Screen>
    );
  }
  return (
    <Screen scroll padded keyboardShouldPersistTaps="handled" testID="part-form">
      <PartForm part={id ? q.data : undefined} />
    </Screen>
  );
}
