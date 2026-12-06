import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { listBikes } from '@/src/api/bikes';
import { qk } from '@/src/api/queryKeys';
import { sortBikes } from '@/src/lib/filters';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { Button, ErrorFallback, Screen, Text } from '@/src/components/ui';
import { BikeCard } from '@/src/components/catalog/browse/BikeCard';
import { Hero } from '@/src/components/catalog/browse/Hero';
import { STORE_MAPS_URL, STORE_NAME, SUPPORT_PHONE } from '@/src/config';
import type { Bike } from '@/src/api/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const SERVICES: { id: string; label: string; icon: IconName; href: '/buy' | '/sell' | '/insurance' | '/parts' }[] = [
  { id: 'buy', label: 'Buy', icon: 'bicycle', href: '/buy' },
  { id: 'sell', label: 'Sell', icon: 'cash-outline', href: '/sell' },
  { id: 'insurance', label: 'Insurance', icon: 'shield-checkmark-outline', href: '/insurance' },
  { id: 'parts', label: 'Spare parts', icon: 'construct-outline', href: '/parts' },
];
const POPULAR_COUNT = 8;
const POPULAR_WIDTH = 220;

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, error, refetch, isRefetching } = useQuery({ queryKey: qk.bikes, queryFn: listBikes });

  const ads = useMemo(() => (data ?? []).filter((b) => b.is_ad), [data]);
  const popular = useMemo(() => sortBikes(data ?? [], 'newest').slice(0, POPULAR_COUNT), [data]);
  const openBike = useCallback((b: Bike) => router.push(`/bike/${b.id}`), [router]);

  if (isLoading) {
    return (
      <Screen testID="home-screen">
        <View testID="screen-loading" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </Screen>
    );
  }
  if (error && !data) {
    return (
      <Screen testID="home-screen">
        <ErrorFallback error={error} retry={() => void refetch()} />
      </Screen>
    );
  }

  return (
    <Screen
      testID="home-screen"
      scroll
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} />}
    >
      <View style={{ padding: space.lg, gap: space.xl }}>
        <Hero ads={ads} onPressBike={openBike} />

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {SERVICES.map((s) => (
            <Pressable
              key={s.id}
              testID={`home-service-${s.id}`}
              onPress={() => router.push(s.href)}
              accessibilityRole="button"
              accessibilityLabel={s.label}
              style={{
                flex: 1,
                minHeight: 80,
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.xs,
                backgroundColor: colors.surface2,
                borderColor: colors.line,
                borderWidth: 1,
                borderRadius: radius.lg,
                padding: space.sm,
              }}
            >
              <Ionicons name={s.icon} size={24} color={colors.accentText} />
              <Text variant="caption" weight="semibold" style={{ textAlign: 'center' }}>
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {popular.length ? (
          <View testID="home-popular" style={{ gap: space.md }}>
            <Text variant="display" displaySize={3}>
              Popular bikes
            </Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={popular}
              keyExtractor={(b) => b.id}
              ItemSeparatorComponent={() => <View style={{ width: space.md }} />}
              renderItem={({ item, index }) => <BikeCard bike={item} index={index} onPress={openBike} width={POPULAR_WIDTH} />}
            />
          </View>
        ) : (
          <Text color="muted" testID="home-popular-empty">
            No bikes are listed right now. Check back soon.
          </Text>
        )}

        <View
          testID="home-store-card"
          style={{
            gap: space.md,
            padding: space.lg,
            backgroundColor: colors.surface2,
            borderColor: colors.line,
            borderWidth: 1,
            borderRadius: radius.lg,
          }}
        >
          <Text variant="display" displaySize={3}>
            Visit our store
          </Text>
          <Text>{STORE_NAME}</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button
              testID="home-store-map"
              title="Open in Maps"
              icon={<Ionicons name="location-outline" size={18} color={colors.primaryText} />}
              onPress={() => void Linking.openURL(STORE_MAPS_URL)}
            />
            <Button
              testID="home-store-call"
              title="Call"
              variant="secondary"
              onPress={() => void Linking.openURL(`tel:${SUPPORT_PHONE.replace(/\s+/g, '')}`)}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}
