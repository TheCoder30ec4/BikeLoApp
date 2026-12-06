import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { API_BASE } from '@/src/config';
import { server } from '../../test/msw/server';
import { ToastProvider } from '@/src/components/ui';
import { ThemeProvider } from '@/src/theme';
import InsuranceScreen from '../../app/(tabs)/insurance';

const mockAuth = { status: 'authed', requireAuth: jest.fn() };
jest.mock('@/src/contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
let qc: QueryClient;
const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialMode="light">
        <QueryClientProvider client={qc}>
          <ToastProvider>
            <InsuranceScreen />
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

const pick = (asset: object) =>
  (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({ canceled: false, assets: [asset] });

const okResponse = { id: 1, user_id: 1, created_at: '2026-01-01T00:00:00Z' };
let calls: globalThis.FormData[];
const captureHandler = () =>
  http.post(`${API_BASE}/sell-bikes/`, async ({ request }) => {
    calls.push((await request.formData()) as never);
    return HttpResponse.json(okResponse, { status: 201 });
  });

beforeEach(() => {
  calls = [];
  mockAuth.status = 'authed';
  qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
});
afterEach(() => {
  server.resetHandlers();
  qc.clear();
  jest.clearAllMocks();
});

const fill = async (extra: Record<string, string>) => {
  await fireEvent.changeText(screen.getByTestId('insurance-brand'), 'Honda');
  await fireEvent.changeText(screen.getByTestId('insurance-model'), 'Activa');
  await fireEvent.changeText(screen.getByTestId('insurance-year'), '2021');
  for (const [id, v] of Object.entries(extra)) await fireEvent.changeText(screen.getByTestId(id), v);
};

describe('Insurance', () => {
  it('shows login prompt for guests', async () => {
    mockAuth.status = 'guest';
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByTestId('insurance-login')).toBeTruthy();
    expect(mockAuth.requireAuth).toHaveBeenCalledWith('/(tabs)/insurance');
  });

  it('existing: sends rc_card and uppercased registration_no', async () => {
    server.use(captureHandler());
    await renderScreen();
    await fireEvent.press(screen.getByTestId('insurance-type-existing'));
    await fill({ 'insurance-registration': ' ka01ab1234 ' });
    pick({ uri: 'file:///rc.pdf', name: 'rc.pdf', mimeType: 'application/pdf', size: 1000 });
    await fireEvent.press(screen.getByTestId('insurance-pick-pdf'));
    expect(await screen.findByTestId('insurance-file-name')).toHaveTextContent('rc.pdf');
    await fireEvent.press(screen.getByTestId('insurance-submit'));
    await waitFor(() => expect(screen.getByTestId('insurance-success')).toBeTruthy());
    const fd = calls[0];
    expect(fd.get('vehicle_type')).toBe('existing');
    expect(fd.get('registration_no')).toBe('KA01AB1234');
    expect(fd.get('year')).toBe('2021');
    expect(fd.get('rc_card')).not.toBeNull();
  });

  it('new: sends invoice and ex_showroom', async () => {
    server.use(captureHandler());
    await renderScreen();
    await fill({ 'insurance-ex-showroom': '85000' });
    pick({ uri: 'file:///inv.png', name: 'inv.png', mimeType: 'image/png', size: 1000 });
    await fireEvent.press(screen.getByTestId('insurance-pick-pdf'));
    await screen.findByTestId('insurance-file-name');
    await fireEvent.press(screen.getByTestId('insurance-submit'));
    await waitFor(() => expect(screen.getByTestId('insurance-success')).toBeTruthy());
    const fd = calls[0];
    expect(fd.get('vehicle_type')).toBe('new');
    expect(fd.get('ex_showroom')).toBe('85000');
    expect(fd.get('invoice')).not.toBeNull();
    expect(fd.get('registration_no')).toBeNull();
  });

  it('blocks a file over 10 MB on the client', async () => {
    server.use(captureHandler());
    await renderScreen();
    await fill({ 'insurance-ex-showroom': '85000' });
    pick({ uri: 'file:///big.pdf', name: 'big.pdf', mimeType: 'application/pdf', size: 11 * 1024 * 1024 });
    await fireEvent.press(screen.getByTestId('insurance-pick-pdf'));
    expect(await screen.findByText('File too large (max 10 MB)')).toBeTruthy();
    expect(screen.queryByTestId('insurance-file-name')).toBeNull();
    await fireEvent.press(screen.getByTestId('insurance-submit'));
    expect(calls).toHaveLength(0);
  });
});
