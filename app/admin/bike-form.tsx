import React from 'react';
import { ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getBike } from '@/src/api/bikes';
import { ApiError } from '@/src/api/client';
import { qk } from '@/src/api/queryKeys';
import { BikeForm } from '@/src/components/admin/bikes/BikeForm';
import { EmptyState, ErrorFallback, Screen } from '@/src/components/ui';

export default function BikeFormScreen() {
  const raw = useLocalSearchParams<{ id?: string | string[] }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const bike = useQuery({ queryKey: qk.bike(id ?? ''), queryFn: () => getBike(id as string), enabled: !!id });

  if (!id) return <BikeForm />;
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
  return <BikeForm bike={bike.data} />;
}
