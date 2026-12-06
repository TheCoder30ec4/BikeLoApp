import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme, shadow } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { PriceText, RemoteImage, Text } from '@/src/components/ui';
import { firstImageUrl } from '@/src/lib/imageUrl';
import type { SparePart } from '@/src/api/types';

export interface PartCardProps {
  part: SparePart;
  index: number;
  onPress(part: SparePart): void;
}

export function PartCard({ part, index, onPress }: PartCardProps) {
  const { colors, scheme } = useTheme();
  const meta = [part.brand, part.condition].map((s) => (s ?? '').trim()).filter(Boolean).join(' · ');
  const compatible = (part.compatible_models ?? '').trim();
  return (
    <Pressable
      testID={`part-card-${index}`}
      onPress={() => onPress(part)}
      accessibilityRole="button"
      accessibilityLabel={part.name}
      style={[
        {
          backgroundColor: colors.surface2,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          overflow: 'hidden',
          flexDirection: 'row',
        },
        shadow('lg', scheme),
      ]}
    >
      <RemoteImage uri={firstImageUrl(part.images)} style={{ width: 112, height: 112 }} accessibilityLabel={part.name} />
      <View style={{ flex: 1, padding: space.md, gap: space.xs, justifyContent: 'center' }}>
        <Text variant="title" numberOfLines={2}>
          {part.name}
        </Text>
        {meta ? (
          <Text variant="small" color="muted" numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
        {compatible ? (
          <Text variant="caption" color="muted" numberOfLines={1}>
            Fits: {compatible}
          </Text>
        ) : null}
        <PriceText rupees={part.price} size="sm" testID="part-price" />
        {part.is_available ? null : (
          <Text variant="caption" weight="semibold" color="danger">
            Out of stock
          </Text>
        )}
      </View>
    </Pressable>
  );
}
