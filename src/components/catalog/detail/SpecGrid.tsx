import React from 'react';
import { View } from 'react-native';
import { Text } from '@/src/components/ui';
import { space } from '@/src/theme';

export interface SpecGridProps {
  specs: { label: string; value: string }[];
  testID?: string;
}

export function SpecGrid({ specs, testID }: SpecGridProps) {
  return (
    <View testID={testID} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {specs.map((s) => (
        <View key={s.label} style={{ width: '47%' }}>
          <Text variant="caption" color="muted">
            {s.label}
          </Text>
          <Text weight="semibold">{s.value}</Text>
        </View>
      ))}
    </View>
  );
}
