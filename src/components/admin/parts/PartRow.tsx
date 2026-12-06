import React from 'react';
import { Pressable, View } from 'react-native';
import { Button, RemoteImage, Text } from '@/src/components/ui';
import { formatPrice } from '@/src/lib/formatPrice';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import type { SparePart } from '@/src/api/types';

export function PartRow({ part, index, onOpen, onDelete, deleting }: { part: SparePart; index: number; onOpen(): void; onDelete(): void; deleting?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
      <Pressable
        testID={`admin-part-row-${index}`}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${part.name}`}
        onPress={onOpen}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}
      >
        <RemoteImage uri={part.images?.[0]?.url} style={{ width: 56, height: 56, borderRadius: radius.sm }} />
        <View style={{ flex: 1 }}>
          <Text weight="semibold" numberOfLines={1}>{part.name}</Text>
          <Text variant="small" color="muted">{formatPrice(part.price)}{part.is_available ? '' : ' - unavailable'}</Text>
        </View>
      </Pressable>
      <Button testID={`admin-part-delete-${index}`} title="Delete" variant="danger" onPress={onDelete} loading={deleting} />
    </View>
  );
}
