import React from 'react';
import { View } from 'react-native';
import { Text } from '@/src/components/ui';
import { space } from '@/src/theme/tokens';
import { SegmentedControl } from './SegmentedControl';

export function YesNoField({
  label,
  value,
  onChange,
  testID,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange(v: boolean): void;
  testID: string;
  disabled?: boolean;
}) {
  return (
    <View>
      <Text variant="small" weight="semibold" style={{ marginBottom: space.xs }}>
        {label}
      </Text>
      <SegmentedControl
        disabled={disabled}
        value={value ? 'yes' : 'no'}
        onChange={(v) => onChange(v === 'yes')}
        options={[
          { value: 'yes', label: 'Yes', testID: `${testID}-yes` },
          { value: 'no', label: 'No', testID: `${testID}-no` },
        ]}
      />
    </View>
  );
}
