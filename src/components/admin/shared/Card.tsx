import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/src/theme';
import { radius, space } from '@/src/theme/tokens';

export function Card({ children, style, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View
      testID={testID}
      style={[{ backgroundColor: colors.surface2, borderColor: colors.line, borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.xs }, style]}
    >
      {children}
    </View>
  );
}
