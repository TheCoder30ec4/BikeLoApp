import React from 'react';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { Button, RemoteImage, Text } from '@/src/components/ui';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';

export interface ManagedImage {
  key: string;
  /** Server path (remote) or local file uri. */
  uri: string;
  local?: boolean;
}

interface Props {
  images: ManagedImage[];
  max: number;
  /** Delete is blocked when images.length <= minKeep. */
  minKeep: number;
  busy?: boolean;
  onAdd(): void;
  onDelete(index: number): void;
  onBlockedDelete(): void;
}

const SIZE = 96;

export function BikeImageManager({ images, max, minKeep, busy, onAdd, onDelete, onBlockedDelete }: Props) {
  const { colors } = useTheme();
  const blocked = images.length <= minKeep;
  const thumb = { width: SIZE, height: SIZE, borderRadius: radius.md, backgroundColor: colors.surface2 };
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="small" weight="semibold" testID="bike-image-count">
        {`${images.length}/${max}`}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {images.map((img, i) => (
          <View key={img.key} style={{ gap: space.xs }}>
            {img.local ? (
              <Image testID={`bike-image-${i}`} source={{ uri: img.uri }} contentFit="contain" style={thumb} accessibilityLabel={`Photo ${i + 1}`} />
            ) : (
              <RemoteImage testID={`bike-image-${i}`} uri={img.uri} style={thumb} accessibilityLabel={`Photo ${i + 1}`} />
            )}
            <Button
              testID={`bike-image-delete-${i}`}
              title="Delete"
              variant="secondary"
              disabled={busy}
              onPress={() => (blocked ? onBlockedDelete() : onDelete(i))}
            />
          </View>
        ))}
      </ScrollView>
      {images.length < max ? (
        <Button testID="bike-image-add" title="Add photos" variant="secondary" onPress={onAdd} disabled={busy} />
      ) : null}
    </View>
  );
}
