import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { render } from '@testing-library/react-native';

export const themeMock = () => {
  const { palette } = jest.requireActual('@/src/theme/tokens');
  return { useTheme: () => ({ colors: palette.light, scheme: 'light', mode: 'system', setMode: jest.fn() }) };
};

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export const renderUi = (ui: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);
