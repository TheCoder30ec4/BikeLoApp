import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { queryClient } from '@/src/api/queryClient';
import { ToastProvider } from '@/src/components/ui';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { ThemeProvider, type ThemeMode } from '@/src/theme';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export const renderWithProviders = (ui: React.ReactElement, mode: ThemeMode = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialMode={mode}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <AuthProvider>{ui}</AuthProvider>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
