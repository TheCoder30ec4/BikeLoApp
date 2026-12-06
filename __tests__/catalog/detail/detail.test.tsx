import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { useLocalSearchParams, router } from 'expo-router';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { ThemeProvider } from '@/src/theme';
import { ToastProvider } from '@/src/components/ui';
import { useAuth } from '@/src/contexts/AuthContext';
import BikeDetail from '@/app/bike/[id]';
import PartDetail from '@/app/part/[id]';

jest.mock('@/src/contexts/AuthContext', () => ({ useAuth: jest.fn() }));

const ID = '3f2b8c1e-5a4d-4e7f-9a10-0123456789ab';
const U = (p: string) => API_BASE + p;
const requireAuth = jest.fn();
const authAs = (kind: 'guest' | 'user' | 'admin') =>
  jest.mocked(useAuth).mockReturnValue({
    status: kind === 'guest' ? 'guest' : 'authed',
    user: kind === 'guest' ? null : { id: 1, name: 'Asha', role: kind },
    isAdmin: kind === 'admin',
    requireAuth,
  } as never);

const bike = {
  id: ID, make: 'Royal Enfield', model_name: 'Classic 350', year: 2020, km_driven: 12000, ownership: 1,
  price: 150000, insurance: true, is_new: false, description: null, is_ad: false, image_count: 1,
  created_at: '2024-01-01T00:00:00Z', updated_at: null,
  images: [{ id: 1, url: '/static/bikes/1/a.jpg', created_at: '2024-01-01T00:00:00Z' }],
};
const part = {
  id: ID, name: 'Brake pad', brand: null, compatible_models: null, price: 900, condition: null, description: null,
  is_available: true, image_count: 0, created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z', images: [],
};
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

jest.setTimeout(20000);

let client: QueryClient;
afterEach(() => client.clear());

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

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
  server.use(
    http.get(U(`/bikes/${ID}`), () => HttpResponse.json(bike)),
    http.get(U(`/spare-parts/${ID}`), () => HttpResponse.json(part)),
    http.get(U('/users/me'), () => HttpResponse.json({ id: 1, name: 'Asha', email: 'a@b.c', phone: '9876543210', role: 'user', status: 'active' })),
  );
});

describe('bike detail', () => {
  it('guest Book calls requireAuth and opens no sheet', async () => {
    authAs('guest');
    await mount(<BikeDetail />);
    await fireEvent.press(await screen.findByTestId('book-button'));
    expect(requireAuth).toHaveBeenCalledWith(`/bike/${ID}`);
    expect(screen.queryByTestId('lead-sheet')).toBeNull();
    expect(screen.getByTestId('bike-detail-price')).toHaveTextContent('₹ 1,50,000/-');
  });

  it('user sheet is prefilled, posts bike_id string, shows success toast', async () => {
    authAs('user');
    let body: Record<string, unknown> = {};
    server.use(
      http.post(U('/leads/capture'), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: 'ok' }, { status: 202 });
      }),
    );
    await mount(<BikeDetail />);
    await screen.findByTestId('bike-detail');
    await waitFor(() => expect(screen.getByTestId('book-button')).toBeEnabled());
    await fireEvent.press(screen.getByTestId('book-button'));
    await waitFor(() => expect(screen.getByTestId('lead-name').props.value).toBe('Asha'));
    expect(screen.getByTestId('lead-phone').props.value).toBe('9876543210');
    await fireEvent.press(screen.getByTestId('lead-submit'));
    expect(await screen.findByText("Request sent. We'll contact you shortly.")).toBeTruthy();
    expect(body.bike_id).toBe(ID);
    expect(typeof body.bike_id).toBe('string');
    expect(screen.queryByTestId('lead-sheet')).toBeNull();
  });

  it('429 shows a rate-limit message and keeps the sheet', async () => {
    authAs('user');
    server.use(http.post(U('/leads/capture'), () => HttpResponse.json({ detail: 'slow' }, { status: 429 })));
    await mount(<BikeDetail />);
    await waitFor(() => expect(screen.getByTestId('book-button')).toBeEnabled());
    await fireEvent.press(screen.getByTestId('book-button'));
    await waitFor(() => expect(screen.getByTestId('lead-name').props.value).toBe('Asha'));
    await fireEvent.press(screen.getByTestId('lead-submit'));
    expect(await screen.findByText(/Too many requests/)).toBeTruthy();
    expect(screen.getByTestId('lead-sheet')).toBeTruthy();
  });

  it('admin sees Edit and Delete, user does not', async () => {
    authAs('admin');
    const view = await mount(<BikeDetail />);
    await fireEvent.press(await screen.findByTestId('admin-edit'));
    expect(router.push).toHaveBeenCalledWith(`/admin/bike-form?id=${ID}`);
    expect(screen.getByTestId('admin-delete')).toBeTruthy();
    await view.unmount();
    authAs('user');
    await mount(<BikeDetail />);
    await screen.findByTestId('bike-detail');
    expect(screen.queryByTestId('admin-edit')).toBeNull();
    expect(screen.queryByTestId('admin-delete')).toBeNull();
  });

  it('404 shows the unavailable state', async () => {
    authAs('guest');
    server.use(http.get(U(`/bikes/${ID}`), () => HttpResponse.json({ detail: 'nf' }, { status: 404 })));
    await mount(<BikeDetail />);
    expect(await screen.findByText('This bike is no longer available')).toBeTruthy();
  });
});

describe('part detail', () => {
  it('renders with null fields and sends part_id', async () => {
    authAs('user');
    let body: Record<string, unknown> = {};
    server.use(
      http.post(U('/leads/capture'), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: 'ok' }, { status: 202 });
      }),
    );
    await mount(<PartDetail />);
    await screen.findByTestId('part-detail');
    await waitFor(() => expect(screen.getByTestId('enquire-button')).toBeEnabled());
    await fireEvent.press(screen.getByTestId('enquire-button'));
    await waitFor(() => expect(screen.getByTestId('lead-name').props.value).toBe('Asha'));
    await fireEvent.press(screen.getByTestId('lead-submit'));
    await screen.findByText("Request sent. We'll contact you shortly.");
    expect(body.part_id).toBe(ID);
  });
});
