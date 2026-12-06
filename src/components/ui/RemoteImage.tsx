import React from 'react';
import { View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme';
import { imageUrl } from '@/src/lib/imageUrl';

export interface RemoteImageProps {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  contentFit?: 'contain';
  testID?: string;
  accessibilityLabel?: string;
}

// ponycave: contain on surface2, never cover. Bike photos must not be cropped.
export function RemoteImage({ uri, style, contentFit = 'contain', testID, accessibilityLabel }: RemoteImageProps) {
  const { colors } = useTheme();
  const box = [{ backgroundColor: colors.surface2 }, style];
  const viewBox = box as StyleProp<ViewStyle>;
  if (!uri) {
    return (
      <View testID={testID} accessibilityLabel={accessibilityLabel} style={[viewBox, { alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="image-outline" size={32} color={colors.muted} />
      </View>
    );
  }
  return (
    <Image
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      source={{ uri: imageUrl(uri) }}
      contentFit={contentFit}
      cachePolicy="disk"
      transition={150}
      style={box}
    />
  );
}
