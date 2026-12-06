import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { palette, type Scheme } from './tokens';

export function navTheme(scheme: Scheme): Theme {
  const c = palette[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: scheme === 'dark',
    colors: {
      ...base.colors,
      background: c.bg,
      card: c.surface,
      text: c.text,
      border: c.line,
      primary: c.primary,
      notification: c.primary,
    },
  };
}
