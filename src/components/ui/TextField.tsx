import React, { useState } from 'react';
import { Pressable, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/src/theme';
import { fonts, MAX_FONT_SCALE, radius, space, typeScale } from '@/src/theme/tokens';
import { Text } from './Text';

export type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  secureToggle?: boolean;
  testID?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function TextField({ label, error, hint, secureToggle, testID, style, containerStyle, secureTextEntry, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(true);
  const secure = secureToggle ? hidden : secureTextEntry;
  return (
    <View style={containerStyle}>
      <Text variant="small" weight="semibold" style={{ marginBottom: space.xs }}>
        {label}
      </Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          {...rest}
          testID={testID}
          secureTextEntry={secure}
          style={[
            {
              minHeight: 48,
              paddingHorizontal: space.md,
              paddingRight: secureToggle ? 72 : space.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: error ? colors.danger : colors.line,
              backgroundColor: colors.surface2,
              color: colors.text,
              fontFamily: fonts.body,
              fontSize: typeScale.body,
            },
            style,
          ]}
        />
        {secureToggle ? (
          <Pressable
            testID={testID ? `${testID}-toggle` : undefined}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={{ position: 'absolute', right: space.md, minHeight: 48, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text variant="small" weight="semibold" color="accentText">
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="small" accessibilityLiveRegion="polite" style={{ color: colors.danger, marginTop: space.xs }}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" color="muted" style={{ marginTop: space.xs }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
