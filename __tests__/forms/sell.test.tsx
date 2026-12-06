import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { render } from '@testing-library/react-native';
import { API_BASE } from '@/src/config';
import { server } from '../../test/msw/server';
import { ToastProvider } from '@/src/components/ui';
import { ThemeProvider } from '@/src/theme';
import SellScreen from '../../app/(tabs)/sell';

const mockAuth = { status: 'authed', requireAuth: jest.fn() };
jest.mock('@/src/contexts/AuthContext', () => ({ useAuth: () => mockAuth }));

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let qc: QueryClient;
const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialMode="light">
        <QueryClientProvider client={qc}>
          <ToastProvider>
            <SellScreen />
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockAuth.status = 'authed';
  qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
});
afterEach(() => {
  server.resetHandlers();
  qc.clear();
});

describe('Sell', () => {
  it('shows login prompt for guests', async () => {
    mockAuth.status = 'guest';
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByTestId('sell-login')).toBeTruthy();
    expect(mockAuth.requireAuth).toHaveBeenCalledWith('/(tabs)/sell');
  });

  it('submits typed JSON with exactly the body keys', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_BASE}/sell-listings/`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 1, user_id: 1, created_at: '2026-01-01T00:00:00Z', ...(body as object) }, { status: 201 });
      }),
    );
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('sell-model'), ' Pulsar 150 ');
    await fireEvent.changeText(screen.getByTestId('sell-year'), '2019');
    await fireEvent.changeText(screen.getByTestId('sell-owners'), '2');
    await fireEvent.press(screen.getByTestId('sell-insurance-yes'));
    await fireEvent.press(screen.getByTestId('sell-finance-no'));
    await fireEvent.press(screen.getByTestId('sell-rc-yes'));
    await fireEvent.press(screen.getByTestId('sell-submit'));
    await waitFor(() => expect(screen.getByTestId('sell-success')).toBeTruthy());
    expect(body).toEqual({
      model: 'Pulsar 150',
      year: 2019,
      no_of_owners: 2,
      insurance_available: true,
      finance_hypothecation: false,
      original_rc_available: true,
    });
  });

  it('blocks a bad year without a request', async () => {
    let hit = false;
    server.use(http.post(`${API_BASE}/sell-listings/`, () => ((hit = true), HttpResponse.json({}, { status: 201 }))));
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('sell-model'), 'X');
    await fireEvent.changeText(screen.getByTestId('sell-year'), '1800');
    await fireEvent.changeText(screen.getByTestId('sell-owners'), '1');
    await fireEvent.press(screen.getByTestId('sell-submit'));
    expect(await screen.findByText('Enter a year between 1900 and 2100')).toBeTruthy();
    expect(hit).toBe(false);
  });
});
