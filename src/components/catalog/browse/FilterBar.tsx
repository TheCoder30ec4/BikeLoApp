import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { Text } from '@/src/components/ui';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress(): void;
  testID?: string;
}

export function Chip({ label, selected, onPress, testID }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        minHeight: 40,
        justifyContent: 'center',
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.line,
        backgroundColor: selected ? colors.primary : colors.surface2,
      }}
    >
      <Text variant="small" weight="semibold" color={selected ? 'primaryText' : 'text'}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface ChipItem {
  key: string;
  label: string;
}

export interface ChipRowProps {
  items: ChipItem[];
  isSelected(key: string): boolean;
  onToggle(key: string): void;
  testIDPrefix: string;
  testID?: string;
}

export function ChipRow({ items, isSelected, onToggle, testIDPrefix, testID }: ChipRowProps) {
  return (
    <View testID={testID}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        data={items}
        keyExtractor={(c) => c.key}
        ItemSeparatorComponent={() => <View style={{ width: space.sm }} />}
        renderItem={({ item }) => (
          <Chip
            label={item.label}
            selected={isSelected(item.key)}
            onPress={() => onToggle(item.key)}
            testID={`${testIDPrefix}-${item.key}`}
          />
        )}
      />
    </View>
  );
}
