import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { listBikes } from '@/src/api/bikes';
import { qk } from '@/src/api/queryKeys';
import { brandChips, filterBikes, sortBikes, type BikeFilters, type SortKey } from '@/src/lib/filters';
import { useTheme } from '@/src/theme';
import { space } from '@/src/theme/tokens';
import { Button, EmptyState, ErrorFallback, Screen, Sheet, Text, TextField } from '@/src/components/ui';
import { BikeCard } from '@/src/components/catalog/browse/BikeCard';
import { Chip, ChipRow } from '@/src/components/catalog/browse/FilterBar';
import { SearchField } from '@/src/components/catalog/browse/SearchField';
import { parseNum } from '@/src/components/catalog/browse/numeric';
import type { Bike } from '@/src/api/types';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price: low' },
  { key: 'price_desc', label: 'Price: high' },
  { key: 'year_desc', label: 'Year: new' },
  { key: 'year_asc', label: 'Year: old' },
];
const OWNERS = [
  { key: '1', label: '1st owner' },
  { key: '2', label: '2 owners' },
  { key: '3', label: '3+ owners' },
];

interface Draft {
  minPrice: string;
  maxPrice: string;
  minYear: string;
  maxKm: string;
  ownership: string;
}
const EMPTY_DRAFT: Draft = { minPrice: '', maxPrice: '', minYear: '', maxKm: '', ownership: '' };

export default function BuyScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, error, refetch, isRefetching } = useQuery({ queryKey: qk.bikes, queryFn: listBikes });
  const [q, setQ] = useState('');
  const [brands, setBrands] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey>('newest');
  const [sheet, setSheet] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [applied, setApplied] = useState<Draft>(EMPTY_DRAFT);

  const chips = useMemo(() => brandChips(data ?? []), [data]);
  const filters = useMemo<BikeFilters>(
    () => ({
      q,
      brands,
      minPrice: parseNum(applied.minPrice),
      maxPrice: parseNum(applied.maxPrice),
      minYear: parseNum(applied.minYear),
      maxKm: parseNum(applied.maxKm),
      ownership: parseNum(applied.ownership),
    }),
    [q, brands, applied],
  );
  const bikes = useMemo(() => sortBikes(filterBikes(data ?? [], filters), sort), [data, filters, sort]);
  const activeCount = Object.values(applied).filter(Boolean).length;

  const toggleBrand = (k: string) => setBrands((b) => (b.includes(k) ? b.filter((x) => x !== k) : [...b, k]));
  const open = useCallback((b: Bike) => router.push(`/bike/${b.id}`), [router]);
  const set = (k: keyof Draft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const reset = () => {
    setDraft(EMPTY_DRAFT);
    setApplied(EMPTY_DRAFT);
    setBrands([]);
    setQ('');
    setSheet(false);
  };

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
        testID="bike-list"
        data={bikes}
        keyExtractor={(b) => b.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: space.lg, gap: space.lg }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} />}
        renderItem={({ item, index }) => <BikeCard bike={item} index={index} onPress={open} />}
        ListEmptyComponent={
          <EmptyState
            testID="buy-empty"
            title="No bikes found"
            message={data?.length ? 'Try a different search or clear the filters.' : 'No bikes are listed right now. Check back soon.'}
            actionLabel={data?.length ? 'Clear filters' : undefined}
            onAction={reset}
          />
        }
      />
    );
  }

  return (
    <Screen testID="buy-screen">
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <SearchField value={q} onChangeText={setQ} placeholder="Search make or model" testID="buy-search" />
          </View>
          <Button
            testID="buy-filter-button"
            variant="secondary"
            title={activeCount ? `Filters (${activeCount})` : 'Filters'}
            onPress={() => {
              setDraft(applied);
              setSheet(true);
            }}
          />
        </View>
        <ChipRow
          items={chips}
          isSelected={(k) => brands.includes(k)}
          onToggle={toggleBrand}
          testIDPrefix="brand-chip"
        />
        <ChipRow
          testID="buy-sort"
          items={SORTS}
          isSelected={(k) => sort === k}
          onToggle={(k) => setSort(k as SortKey)}
          testIDPrefix="buy-sort"
        />
      </View>
      {body}
      <Sheet visible={sheet} onClose={() => setSheet(false)} title="Filters" testID="buy-filter-sheet">
        <View style={{ gap: space.md }}>
          <TextField label="Min price (₹)" keyboardType="number-pad" value={draft.minPrice} onChangeText={set('minPrice')} testID="filter-min-price" />
          <TextField label="Max price (₹)" keyboardType="number-pad" value={draft.maxPrice} onChangeText={set('maxPrice')} testID="filter-max-price" />
          <TextField label="Year (from)" keyboardType="number-pad" value={draft.minYear} onChangeText={set('minYear')} testID="filter-min-year" />
          <TextField label="Max km driven" keyboardType="number-pad" value={draft.maxKm} onChangeText={set('maxKm')} testID="filter-max-km" />
          <Text variant="small" weight="semibold">
            Ownership
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {OWNERS.map((o) => (
              <Chip
                key={o.key}
                label={o.label}
                selected={draft.ownership === o.key}
                onPress={() => setDraft((d) => ({ ...d, ownership: d.ownership === o.key ? '' : o.key }))}
                testID={`filter-owner-${o.key}`}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="Reset" variant="secondary" fullWidth onPress={reset} testID="filter-reset" />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Apply"
                fullWidth
                testID="filter-apply"
                onPress={() => {
                  setApplied(draft);
                  setSheet(false);
                }}
              />
            </View>
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}
