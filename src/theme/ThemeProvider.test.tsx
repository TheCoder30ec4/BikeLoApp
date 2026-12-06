import React from 'react';
import { Text } from 'react-native';
import { render, screen, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as RN from 'react-native';
import { ThemeProvider, useTheme, type ThemeMode } from './ThemeProvider';
import { palette } from './tokens';

let api: ReturnType<typeof useTheme>;
function Probe() {
  api = useTheme();
  return <Text testID="bg">{api.colors.bg}</Text>;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
});
afterEach(() => jest.restoreAllMocks());

const mount = (initialMode?: ThemeMode) =>
  render(
    <ThemeProvider initialMode={initialMode}>
      <Probe />
    </ThemeProvider>,
  );

describe('ThemeProvider', () => {
  it('follows system dark', async () => {
    await mount();
    expect(screen.getByTestId('bg').props.children).toBe(palette.dark.bg);
    expect(api.scheme).toBe('dark');
  });

  it('manual light wins over system dark and persists', async () => {
    await mount();
    await act(async () => api.setMode('light'));
    expect(api.scheme).toBe('light');
    expect(screen.getByTestId('bg').props.children).toBe(palette.light.bg);
    expect(await AsyncStorage.getItem('theme-mode')).toBe('light');
  });

  it('restores persisted mode', async () => {
    await AsyncStorage.setItem('theme-mode', 'light');
    await mount();
    await waitFor(() => expect(api.mode).toBe('light'));
    expect(api.scheme).toBe('light');
  });
});
