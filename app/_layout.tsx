import 'react-native-reanimated';
import { useEffect } from 'react';
import { ThemeProvider as NavThemeProvider } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient, setupFocusManager } from '@/src/api/queryClient';
import { ErrorFallback, ToastProvider } from '@/src/components/ui';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { navTheme, ThemeProvider, useAppFonts, useTheme } from '@/src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = { anchor: '(tabs)' };

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <ThemeProvider>
      <ErrorFallback error={error} retry={() => void retry()} />
    </ThemeProvider>
  );
}

function Shell() {
  const { scheme } = useTheme();
  const fontsReady = useAppFonts();
  const { status } = useAuth();
  const ready = fontsReady && status !== 'restoring';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <NavThemeProvider value={navTheme(scheme)}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="bike/[id]" />
        <Stack.Screen name="part/[id]" />
        <Stack.Screen name="admin" />
      </Stack>
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => setupFocusManager(), []);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <AuthProvider>
              <Shell />
            </AuthProvider>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
