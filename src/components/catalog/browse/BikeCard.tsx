import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme, shadow } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { PriceText, RemoteImage, Text } from '@/src/components/ui';
import { firstImageUrl } from '@/src/lib/imageUrl';
import type { Bike } from '@/src/api/types';

export interface BikeCardProps {
  bike: Bike;
  index: number;
  onPress(bike: Bike): void;
  /** Fixed width for horizontal rows; omit for full-width list cards. */
  width?: number;
}

export function BikeCard({ bike, index, onPress, width }: BikeCardProps) {
  const { colors, scheme } = useTheme();
  const title = `${bike.make} ${bike.model_name}`.trim();
  const owners = bike.ownership === 1 ? '1 owner' : `${bike.ownership} owners`;
  const meta = `${bike.year} · ${bike.km_driven.toLocaleString('en-IN')} km · ${owners}`;
  return (
    <Pressable
      testID={`bike-card-${index}`}
      onPress={() => onPress(bike)}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        {
          width,
          backgroundColor: colors.surface2,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          overflow: 'hidden',
        },
        shadow('lg', scheme),
      ]}
    >
      <RemoteImage uri={firstImageUrl(bike.images)} style={{ width: '100%', aspectRatio: 4 / 3 }} accessibilityLabel={title} />
      <View style={{ padding: space.md, gap: space.xs }}>
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="small" color="muted" numberOfLines={1}>
          {meta}
        </Text>
        <PriceText rupees={bike.price} testID="bike-price" />
      </View>
    </Pressable>
  );
}
