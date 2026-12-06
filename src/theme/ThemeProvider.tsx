import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { palette, type Colors, type Scheme } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODE_KEY = 'theme-mode';

interface ThemeValue {
  colors: Colors;
  scheme: Scheme;
  mode: ThemeMode;
  setMode(m: ThemeMode): void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

const isMode = (v: unknown): v is ThemeMode => v === 'system' || v === 'light' || v === 'dark';

export function ThemeProvider({ children, initialMode }: { children: React.ReactNode; initialMode?: ThemeMode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode ?? 'system');

  useEffect(() => {
    if (initialMode) return;
    let cancelled = false;
    AsyncStorage.getItem(THEME_MODE_KEY)
      .then((v) => {
        if (!cancelled && isMode(v)) setModeState(v);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialMode]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(THEME_MODE_KEY, m).catch(() => {});
  }, []);

  const scheme: Scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette[scheme].bg).catch(() => {});
  }, [scheme]);

  const value = useMemo(
    () => ({ colors: palette[scheme] as Colors, scheme, mode, setMode }),
    [scheme, mode, setMode],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}
