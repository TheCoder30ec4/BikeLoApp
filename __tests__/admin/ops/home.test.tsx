import { fireEvent, render, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { router } from 'expo-router';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import AdminHome from '@/app/admin/index';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/src/theme';
import { ToastProvider } from '@/src/components/ui';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

let client: QueryClient | undefined;
const cleanupClient = () => client?.clear();

const mount = (ui: React.ReactElement) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
  return render(
    <QueryClientProvider client={client}>
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialMode="light">
          <ToastProvider>{ui}</ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
};


jest.setTimeout(20000);
const U = (p: string) => API_BASE + p;

afterEach(cleanupClient);

describe('admin home', () => {
  it('renders counts, shows "-" on failure, and navigates', async () => {
    server.use(
      http.get(U('/bikes/'), () => HttpResponse.json([{ id: 'a' }, { id: 'b' }])),
      http.get(U('/spare-parts/'), () => HttpResponse.json([{ id: 'p' }])),
      http.get(U('/users'), () => HttpResponse.json({ detail: 'boom' }, { status: 500 })),
      http.get(U('/sell-listings/'), () => HttpResponse.json([{ id: 1 }], { headers: { 'X-Total-Count': '42' } })),
      http.get(U('/sell-bikes/'), () => HttpResponse.json([{ id: 1 }], { headers: { 'X-Total-Count': '7' } })),
    );
    await mount(<AdminHome />);
    expect(await screen.findByText('2')).toBeTruthy();
    expect(await screen.findByText('42')).toBeTruthy();
    expect(await screen.findByText('7')).toBeTruthy();
    expect(screen.getByTestId('admin-count-parts')).toHaveTextContent('1');
    expect(screen.getByTestId('admin-count-users')).toHaveTextContent('-');
    await fireEvent.press(screen.getByTestId('admin-card-sell-listings'));
    expect(router.push).toHaveBeenCalledWith('/admin/sell-listings');
  });
});
