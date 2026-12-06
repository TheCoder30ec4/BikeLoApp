import { AppState } from 'react-native';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { ApiError } from './client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (n, e) => e instanceof ApiError && (e.status === 0 || e.status >= 500) && n < 2,
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});

export function setupFocusManager(): () => void {
  const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
  return () => sub.remove();
}
