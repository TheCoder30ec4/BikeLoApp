import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '@/src/theme';
import { fonts, MAX_FONT_SCALE, typeScale, type ColorName } from '@/src/theme/tokens';

export type TextVariant = 'display' | 'title' | 'body' | 'small' | 'caption';
export type TextWeight = 'regular' | 'semibold' | 'bold';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  displaySize?: 1 | 2 | 3;
  color?: ColorName;
  weight?: TextWeight;
};

const bodyFont = { regular: fonts.body, semibold: fonts.bodySemiBold, bold: fonts.bodyBold } as const;

export function Text({ variant = 'body', displaySize = 2, color, weight, style, maxFontSizeMultiplier, ...rest }: TextProps) {
  const { colors } = useTheme();
  const isDisplay = variant === 'display';
  const resolved = colors[color ?? (isDisplay ? 'textStrong' : 'text')];
  const base = isDisplay
    ? { fontFamily: fonts.display, fontSize: typeScale[`display${displaySize}` as const], textTransform: 'uppercase' as const }
    : {
        fontFamily: bodyFont[weight ?? (variant === 'title' ? 'bold' : 'regular')],
        fontSize: typeScale[variant],
      };
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? MAX_FONT_SCALE}
      style={[base, { color: resolved }, style]}
    />
  );
}
