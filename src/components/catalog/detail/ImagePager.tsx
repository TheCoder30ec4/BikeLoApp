import React, { useState } from 'react';
import { FlatList, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { RemoteImage } from '@/src/components/ui';
import { useTheme } from '@/src/theme';

export interface ImagePagerProps {
  urls: string[];
  testID: string;
  label: string;
}

export function ImagePager({ urls, testID, label }: ImagePagerProps) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const [page, setPage] = useState(0);
  const height = Math.round(width * 0.75);
  const data = urls.length ? urls : [null];
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  return (
    <View>
      <FlatList
        testID={testID}
        data={data}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(u, i) => `${i}-${u ?? 'none'}`}
        onMomentumScrollEnd={onEnd}
        renderItem={({ item, index }) => (
          <RemoteImage
            uri={item}
            testID={`${testID}-${index}`}
            accessibilityLabel={`${label}, photo ${index + 1} of ${data.length}`}
            contentFit="contain"
            style={{ width, height }}
          />
        )}
      />
      {data.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 8 }}>
          {data.map((_, i) => (
            <View
              key={i}
              testID={`${testID}-dot-${i}`}
              style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === page ? colors.primary : colors.line }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
