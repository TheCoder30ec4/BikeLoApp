// Design tokens: task.md section 6. Source of truth: website Bike-Lo/src/index.css.
// Every text/background pair is >= 4.5:1 (checked by theme/contrast.test.ts). Check any new colour.

export const palette = {
  light: {
    bg:          '#FFFFFF', // --surface
    surface:     '#FFFFFF',
    surface2:    '#FAFAF8', // --surface-2 (cards, inputs, chips)
    text:        '#0B0B0C', // --brand-ink
    textStrong:  '#1C1C1E', // --brand-charcoal
    muted:       '#5C5C5F', // --ink-muted (6.66:1 on white)
    line:        '#E4E4E0', // --line
    primary:     '#E10600', // --brand-red, buttons and links (4.97:1 white-on-red)
    primaryText: '#FFFFFF',
    accentText:  '#E10600', // red text on bg
    danger:      '#9E0000', // --brand-red-deep (destructive)
    success:     '#1E7B34',
    overlay:     'rgba(11,11,12,0.5)',
  },
  dark: {
    bg:          '#0E0E10',
    surface:     '#141416',
    surface2:    '#1A1A1D', // raised surfaces get LIGHTER in dark mode
    text:        '#F5F5F3', // 17.67:1 on bg
    textStrong:  '#FFFFFF',
    muted:       '#A6A6AB', // 7.96:1 on bg, 7.16:1 on surface2
    line:        '#2E2E33',
    primary:     '#E10600', // same button red; white text 4.97:1
    primaryText: '#FFFFFF',
    accentText:  '#FF4D42', // red TEXT on dark bg (5.87:1 on bg, 5.29:1 on surface2); never #E10600 text on dark
    danger:      '#FF6B61',
    success:     '#4CC26A',
    overlay:     'rgba(0,0,0,0.6)',
  },
} as const;

export type Scheme = keyof typeof palette; // 'light' | 'dark'
export type ColorName = keyof typeof palette.light;
export type Colors = { [K in ColorName]: string };

export const radius = { sm: 4, md: 6 /* 0.375rem */, lg: 10, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Shadow colour for light-mode shadows (--brand-ink). Dark mode uses no shadows. */
export const SHADOW_COLOR = '#0B0B0C';

export type ShadowLevel = 'sm' | 'lg' | '2xl';
export interface ShadowStyle {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

/**
 * Light mode only. In dark mode use NO shadow: show elevation with surface2 + a 1px `line` border.
 * shadowRadius is half the CSS blur (RN radius ~ blur/2).
 */
export const shadows: Record<ShadowLevel, ShadowStyle> = {
  sm:    { shadowColor: SHADOW_COLOR, shadowOffset: { width: 0, height: 1 },  shadowOpacity: 0.1,  shadowRadius: 1.5, elevation: 1 },
  lg:    { shadowColor: SHADOW_COLOR, shadowOffset: { width: 0, height: 4 },  shadowOpacity: 0.12, shadowRadius: 3,   elevation: 3 },
  '2xl': { shadowColor: SHADOW_COLOR, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.25, shadowRadius: 12,  elevation: 8 },
};

/** Font family names, equal to the @expo-google-fonts export names (useFonts keys). */
export const fonts = {
  display: 'BarlowCondensed_800ExtraBold_Italic',
  displayBlack: 'BarlowCondensed_900Black_Italic',
  body: 'Figtree_400Regular',
  bodySemiBold: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
} as const;
export type FontName = (typeof fonts)[keyof typeof fonts];

/** Type scale (font sizes in dp). Display text is uppercase. Respect system font scale; cap at 1.3. */
export const typeScale = {
  display1: 32,
  display2: 28,
  display3: 24,
  title: 20,
  body: 16,
  small: 14,
  caption: 12,
} as const;
export type TypeScaleKey = keyof typeof typeScale;

export const MAX_FONT_SCALE = 1.3;
