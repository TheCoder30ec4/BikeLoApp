import React from 'react';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';
import { Text } from './Text';

export interface ButtonProps {
  title: string;
  onPress(): void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, fullWidth, testID, style }: ButtonProps) {
  const { colors, scheme } = useTheme();
  const blocked = !!(disabled || loading);
  const look = {
    primary: { bg: colors.primary, fg: colors.primaryText, border: colors.primary },
    secondary: { bg: colors.surface2, fg: colors.text, border: colors.line },
    ghost: { bg: 'transparent', fg: colors.accentText, border: 'transparent' },
    // danger token is light-on-dark in dark mode, so flip the label colour for contrast.
    danger: { bg: colors.danger, fg: scheme === 'dark' ? colors.bg : colors.primaryText, border: colors.danger },
  }[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: blocked, busy: !!loading }}
      disabled={blocked}
      onPress={() => {
        if (!blocked) onPress();
      }}
      style={[
        {
          minHeight: 48,
          paddingHorizontal: space.xl,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: look.border,
          backgroundColor: look.bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          opacity: blocked && !loading ? 0.5 : 1,
        },
        fullWidth && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator testID={testID ? `${testID}-loading` : 'button-loading'} color={look.fg} />
      ) : (
        <>
          {icon ? <View style={{ marginRight: space.sm }}>{icon}</View> : null}
          <Text weight="semibold" style={{ color: look.fg }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
