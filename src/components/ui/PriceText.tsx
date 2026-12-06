import React from 'react';
import { useTheme } from '@/src/theme';
import { fonts } from '@/src/theme/tokens';
import { formatPrice } from '@/src/lib/formatPrice';
import { Text, type TextProps } from './Text';

const SIZES = { sm: 18, md: 24, lg: 32 } as const;

export type PriceTextProps = Omit<TextProps, 'children'> & { rupees: number; size?: keyof typeof SIZES };

export function PriceText({ rupees, size = 'md', style, ...rest }: PriceTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      style={[{ fontFamily: fonts.display, fontSize: SIZES[size], color: colors.accentText, textTransform: 'uppercase' }, style]}
    >
      {formatPrice(rupees)}
    </Text>
  );
}
