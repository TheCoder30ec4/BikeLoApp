import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/src/theme';
import { fonts, MAX_FONT_SCALE, radius, space, typeScale } from '@/src/theme/tokens';

export interface SearchFieldProps {
  value: string;
  onChangeText(v: string): void;
  placeholder: string;
  testID?: string;
}

export function SearchField({ value, onChangeText, placeholder, testID }: SearchFieldProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface2,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.md,
        paddingHorizontal: space.md,
        minHeight: 48,
        gap: space.sm,
      }}
    >
      <Ionicons name="search" size={20} color={colors.muted} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={{ flex: 1, color: colors.text, fontFamily: fonts.body, fontSize: typeScale.body }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12}>
          <Ionicons name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
