import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, View, useWindowDimensions, type ViewToken } from 'react-native';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { PriceText, RemoteImage, Text } from '@/src/components/ui';
import { Logo } from '@/src/components/brand/Logo';
import { firstImageUrl } from '@/src/lib/imageUrl';
import { TAGLINE, TAGLINE_SUB } from '@/src/config';
import type { Bike } from '@/src/api/types';

export const HERO_INTERVAL_MS = 5000;

export interface HeroProps {
  ads: Bike[];
  onPressBike(bike: Bike): void;
}

export function Hero({ ads, onPressBike }: HeroProps) {
  const { colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const width = screenWidth - space.lg * 2;
  const listRef = useRef<FlatList<Bike>>(null);
  const indexRef = useRef(0);
  const [active, setActive] = useState(0);
  const count = ads.length;

  useEffect(() => {
    indexRef.current = 0;
    setActive(0);
    if (count < 2) return;
    const id = setInterval(() => {
      const next = (indexRef.current + 1) % count;
      indexRef.current = next;
      listRef.current?.scrollToIndex({ index: next, animated: true });
    }, HERO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [count, ads]);

  const onViewable = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const i = viewableItems[0]?.index;
    if (i != null) {
      indexRef.current = i;
      setActive(i);
    }
  }, []);

  if (count === 0) {
    return (
      <View
        testID="home-hero"
        style={{
          alignItems: 'center',
          gap: space.md,
          padding: space.xl,
          borderRadius: radius.lg,
          backgroundColor: colors.surface2,
          borderWidth: 1,
          borderColor: colors.line,
        }}
      >
        <Logo variant="full" height={96} />
        <Text variant="display" displaySize={3} style={{ textAlign: 'center' }}>
          {TAGLINE}
        </Text>
        <Text color="muted" style={{ textAlign: 'center' }}>
          {TAGLINE_SUB}
        </Text>
      </View>
    );
  }

  return (
    <View testID="home-hero" style={{ gap: space.sm }}>
      <FlatList
        ref={listRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={ads}
        keyExtractor={(b) => b.id}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollToIndexFailed={({ index }) => listRef.current?.scrollToOffset({ offset: width * index, animated: true })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item, index }) => (
          <Pressable
            testID={`home-hero-slide-${index}`}
            onPress={() => onPressBike(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.make} ${item.model_name}`}
            style={{ width, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line }}
          >
            <RemoteImage uri={firstImageUrl(item.images)} style={{ width: '100%', aspectRatio: 16 / 9 }} />
            <View style={{ padding: space.md, gap: space.xs }}>
              <Text variant="display" displaySize={3} numberOfLines={1}>
                {item.make} {item.model_name}
              </Text>
              <PriceText rupees={item.price} />
            </View>
          </Pressable>
        )}
      />
      {count > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.xs }}>
          {ads.map((b, i) => (
            <View
              key={b.id}
              style={{ width: 8, height: 8, borderRadius: radius.pill, backgroundColor: i === active ? colors.primary : colors.line }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
