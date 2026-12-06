import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { setTokens } from '@/src/api/client';
import SellListings from '@/app/admin/sell-listings';
import Insurance from '@/app/admin/insurance';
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


jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///cache/', downloadAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.setTimeout(20000);

const U = (p: string) => API_BASE + p;
const listing = (i: number) => ({
  id: i, user_id: 5, model: `Model ${i}`, year: 2020, no_of_owners: 1, insurance_available: true,
  finance_hypothecation: false, original_rc_available: true, created_at: '2024-01-01T00:00:00Z',
});

afterEach(cleanupClient);
beforeEach(() => jest.clearAllMocks());

describe('sell listings inbox', () => {
  it('pages with limit 20, total from X-Total-Count, next page uses offset', async () => {
    const seen: { limit: string | null; offset: string | null }[] = [];
    server.use(http.get(U('/sell-listings/'), ({ request }) => {
      const u = new URL(request.url);
      const limit = u.searchParams.get('limit');
      const offset = u.searchParams.get('offset');
      seen.push({ limit, offset });
      const start = Number(offset ?? 0);
      const items = Array.from({ length: Math.min(20, 25 - start) }, (_, i) => listing(start + i));
      return HttpResponse.json(items, { headers: { 'X-Total-Count': '25' } });
    }));
    await mount(<SellListings />);
    expect(await screen.findByTestId('sell-listing-row-0')).toBeTruthy();
    expect(screen.getByTestId('sell-listings-list-footer')).toHaveTextContent('Showing 20 of 25');
    expect(seen[0].limit).toBe('20');
    await fireEvent(screen.getByTestId('sell-listings-list'), 'endReached');
    await waitFor(() => expect(screen.getByTestId('sell-listings-list-footer')).toHaveTextContent('Showing 25 of 25'));
    expect(seen[1]).toEqual({ limit: '20', offset: '20' });
    await fireEvent(screen.getByTestId('sell-listings-list'), 'endReached');
    expect(seen).toHaveLength(2);
  });
});

describe('insurance inbox', () => {
  it('doc button downloads with Bearer then shares', async () => {
    await setTokens({ access_token: 'tok123', refresh_token: 'r' } as never);
    server.use(http.get(U('/sell-bikes/'), () =>
      HttpResponse.json([{
        id: 7, user_id: 5, vehicle_type: 'existing', registration_no: 'MH12AB1234', brand: 'Honda', model: 'Shine', year: 2019,
        ex_showroom: null, invoice_url: null, rc_card_url: '/sell-bikes/7/documents/rc_card', created_at: '2024-01-01T00:00:00Z', updated_at: null,
      }], { headers: { 'X-Total-Count': '1' } })));
    jest.mocked(FileSystem.downloadAsync).mockResolvedValue({ status: 200, uri: 'file:///cache/sell-bike-7-rc_card.pdf', headers: {}, mimeType: 'application/pdf' } as never);
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    await mount(<Insurance />);
    await fireEvent.press(await screen.findByTestId('insurance-doc-0'));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalled());
    const [url, , opts] = jest.mocked(FileSystem.downloadAsync).mock.calls[0];
    expect(url).toBe(U('/sell-bikes/7/documents/rc_card'));
    expect(opts?.headers).toEqual({ Authorization: 'Bearer tok123' });
    expect(jest.mocked(Sharing.shareAsync).mock.calls[0][0]).toBe('file:///cache/sell-bike-7-rc_card.pdf');
  });
});
