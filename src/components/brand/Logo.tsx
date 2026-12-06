import React from 'react';
import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';
import { APP_NAME } from '@/src/config';

import Full from '../../../assets/brand/logo-full.svg';
import FullDark from '../../../assets/brand/logo-full-dark.svg';
import Horizontal from '../../../assets/brand/logo-horizontal.svg';
import HorizontalDark from '../../../assets/brand/logo-horizontal-dark.svg';
import Mark from '../../../assets/brand/mark-2t.svg';
import MarkDark from '../../../assets/brand/mark-2t-dark.svg';
import Wordmark from '../../../assets/brand/wordmark.svg';
import WordmarkDark from '../../../assets/brand/wordmark-dark.svg';

export interface LogoProps {
  variant: 'full' | 'horizontal' | 'mark' | 'wordmark';
  height?: number;
  testID?: string;
}

type Entry = { light: FC<SvgProps>; dark: FC<SvgProps>; ratio: number };

// ratio = viewBox width / height
const LOGOS: Record<LogoProps['variant'], Entry> = {
  full: { light: Full, dark: FullDark, ratio: 967 / 340 },
  horizontal: { light: Horizontal, dark: HorizontalDark, ratio: 693 / 150 },
  mark: { light: Mark, dark: MarkDark, ratio: 240 / 200 },
  wordmark: { light: Wordmark, dark: WordmarkDark, ratio: 637 / 130 },
};

export function Logo({ variant, height = 40, testID }: LogoProps) {
  const { scheme } = useTheme();
  const e = LOGOS[variant];
  const Svg = scheme === 'dark' ? e.dark : e.light;
  return <Svg testID={testID} width={Math.round(height * e.ratio)} height={height} accessibilityLabel={APP_NAME} />;
}
