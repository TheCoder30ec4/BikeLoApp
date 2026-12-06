import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { listParts } from '@/src/api/parts';
import { qk } from '@/src/api/queryKeys';
import { brandChips, filterParts, sortParts, type SortKey } from '@/src/lib/filters';
import { useTheme } from '@/src/theme';
import { space } from '@/src/theme/tokens';
import { EmptyState, ErrorFallback, Screen } from '@/src/components/ui';
import { PartCard } from '@/src/components/catalog/browse/PartCard';
import { ChipRow } from '@/src/components/catalog/browse/FilterBar';
import { SearchField } from '@/src/components/catalog/browse/SearchField';
import type { SparePart } from '@/src/api/types';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price: low' },
  { key: 'price_desc', label: 'Price: high' },
];

export default function PartsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, error, refetch, isRefetching } = useQuery({ queryKey: qk.parts, queryFn: listParts });
  const [q, setQ] = useState('');
  const [brands, setBrands] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey>('newest');

  const chips = useMemo(() => brandChips(data ?? []), [data]);
  const parts = useMemo(() => sortParts(filterParts(data ?? [], { q, brands }), sort), [data, q, brands, sort]);
  const toggleBrand = (k: string) => setBrands((b) => (b.includes(k) ? b.filter((x) => x !== k) : [...b, k]));
  const open = useCallback((p: SparePart) => router.push(`/part/${p.id}`), [router]);

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <View testID="screen-loading" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  } else if (error && !data) {
    body = <ErrorFallback error={error} retry={() => void refetch()} />;
  } else {
    body = (
      <FlatList
        testID="part-list"
        data={parts}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} />}
        renderItem={({ item, index }) => <PartCard part={item} index={index} onPress={open} />}
        ListEmptyComponent={
          <EmptyState
            testID="parts-empty"
            title="No parts found"
            message={data?.length ? 'Try a different search or brand.' : 'No spare parts are listed right now. Check back soon.'}
          />
        }
      />
    );
  }

  return (
    <Screen testID="parts-screen">
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
        <SearchField value={q} onChangeText={setQ} placeholder="Search parts, brand or model" testID="parts-search" />
        <ChipRow items={chips} isSelected={(k) => brands.includes(k)} onToggle={toggleBrand} testIDPrefix="brand-chip" />
        <ChipRow items={SORTS} isSelected={(k) => sort === k} onToggle={(k) => setSort(k as SortKey)} testIDPrefix="parts-sort" />
      </View>
      {body}
    </Screen>
  );
}
