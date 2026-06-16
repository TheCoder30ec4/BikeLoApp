/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#e31e24';
const tintColorDark = '#ffb4ab';

export const Colors = {
  light: {
    text: '#121414',
    background: '#f9f9f9',
    tint: tintColorLight,
    icon: '#5d3f3c',
    tabIconDefault: '#5d3f3c',
    tabIconSelected: tintColorLight,
    primary: '#e31e24',
    secondary: '#474746',
    surface: '#ffffff',
    surfaceContainerHighest: '#e2e2e2',
    primaryContainer: '#e31e24',
    onPrimaryContainer: '#fffafa',
    onPrimaryFixedVariant: '#93000d',
    surfaceContainerLow: '#f1f1f1',
    surfaceContainer: '#eaeaea',
    surfaceContainerHigh: '#e2e2e2',
    tertiary: '#2d73ce',
    outlineVariant: '#c0c0c0',
  },
  dark: {
    text: '#E2E2E2',
    background: '#121414',
    tint: '#BA0013',
    icon: '#C8C6C5',
    tabIconDefault: '#C8C6C5',
    tabIconSelected: '#BA0013',
    primary: '#BA0013', // Pulse Red
    secondary: '#C8C6C5',
    surface: '#1A1C1C', // Foundation Base
    surfaceContainerHighest: '#333535',
    primaryContainer: '#4B0007',
    onPrimaryContainer: '#FFDAD9',
    onPrimaryFixedVariant: '#BA0013',
    surfaceContainerLow: '#222424', // Level 1 (Slightly lighter)
    surfaceContainerLowest: '#2C2E2E', // Level 2 (Lighter still)
    surfaceContainerHigh: '#151717', // Level 3 (Darker than base)
    tertiary: '#005AB0', // Precision Blue
    outlineVariant: 'rgba(255,255,255,0.15)', // Ghost Border
  },
};

export const Typography = {
  headline: 'SpaceGrotesk_700Bold',
  display: 'SpaceGrotesk_700Bold',
  body: 'Inter_400Regular',
  label: 'Inter_500Medium',
  mono: 'SpaceGrotesk_400Regular', // Using Grotesk or a mono font if preferred
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
