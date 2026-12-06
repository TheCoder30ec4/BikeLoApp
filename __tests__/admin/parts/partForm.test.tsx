import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { useLocalSearchParams, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { ThemeProvider } from '@/src/theme';
import { ToastProvider } from '@/src/components/ui';
import PartFormScreen from '@/app/admin/part-form';

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const ID = '3f2b8c1e-5a4d-4e7f-9a10-0123456789ab';
const U = (p: string) => API_BASE + p;
const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const part = {
  id: ID, name: 'Brake pad', brand: 'Bosch', compatible_models: null, price: 900, condition: null, description: 'old',
  is_available: true, image_count: 1, created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z',
  images: [{ id: 1, url: '/static/parts/1/a.jpg', created_at: '2024-01-01T00:00:00Z' }],
};
const asset = (n: number) => ({ uri: `file:///p${n}.jpg`, fileName: `p${n}.jpg`, mimeType: 'image/jpeg', fileSize: 1000 });

jest.setTimeout(20000);

let client: QueryClient;
let appended: [string, unknown][];
afterEach(() => {
  client.clear();
  jest.mocked(FormData.prototype.append).mockRestore?.();
});

const mount = (ui: React.ReactElement) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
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
const keys = () => appended.map(([k]) => k);
const pick = (n: number) =>
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({ canceled: false, assets: Array.from({ length: n }, (_, i) => asset(i + 1)) } as never);

beforeEach(() => {
  jest.clearAllMocks();
  appended = [];
  const orig = FormData.prototype.append;
  jest.spyOn(FormData.prototype, 'append').mockImplementation(function (this: FormData, k: string, v: never) {
    appended.push([k, v]);
    return orig.call(this, k, v);
  } as never);
  jest.mocked(ImagePicker.requestMediaLibraryPermissionsAsync).mockResolvedValue({ granted: true } as never);
  server.use(
    http.post(U('/spare-parts/'), () => HttpResponse.json(part, { status: 201 })),
    http.put(U(`/spare-parts/${ID}`), () => HttpResponse.json(part)),
    http.get(U(`/spare-parts/${ID}`), () => HttpResponse.json(part)),
  );
});

describe('create', () => {
  beforeEach(() => jest.mocked(useLocalSearchParams).mockReturnValue({}));

  it('posts multipart fields and images, omitting empty optionals', async () => {
    pick(2);
    await mount(<PartFormScreen />);
    await fireEvent.changeText(await screen.findByTestId('part-form-name'), ' Chain ');
    await fireEvent.changeText(screen.getByTestId('part-form-price'), '1200');
    await fireEvent.changeText(screen.getByTestId('part-form-brand'), 'Rolon');
    await fireEvent.press(screen.getByTestId('part-image-add'));
    await screen.findByTestId('part-image-1');
    expect(jest.mocked(ImagePicker.launchImageLibraryAsync)).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: false, quality: 0.7, allowsMultipleSelection: true, selectionLimit: 5 }),
    );
    await fireEvent.press(screen.getByTestId('part-form-submit'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(appended).toEqual(
      expect.arrayContaining([
        ['name', 'Chain'], ['price', '1200'], ['brand', 'Rolon'], ['is_available', 'true'],
        ['image_1', { uri: 'file:///p1.jpg', name: 'p1.jpg', type: 'image/jpeg' }],
        ['image_2', { uri: 'file:///p2.jpg', name: 'p2.jpg', type: 'image/jpeg' }],
      ]),
    );
    expect(keys()).not.toContain('condition');
    expect(keys()).not.toContain('description');
  });

  it('enforces max 5 images', async () => {
    pick(5);
    await mount(<PartFormScreen />);
    await fireEvent.press(await screen.findByTestId('part-image-add'));
    await screen.findByTestId('part-image-4');
    expect(screen.queryByTestId('part-image-add')).toBeNull();
    pick(3);
    await fireEvent.press(screen.getByTestId('part-image-delete-0'));
    await fireEvent.press(screen.getByTestId('part-image-add'));
    await waitFor(() => expect(jest.mocked(ImagePicker.launchImageLibraryAsync)).toHaveBeenLastCalledWith(expect.objectContaining({ selectionLimit: 1 })));
    await waitFor(() => expect(screen.queryByTestId('part-image-5')).toBeNull());
  });

  it('blocks submit on invalid input', async () => {
    await mount(<PartFormScreen />);
    await fireEvent.press(await screen.findByTestId('part-form-submit'));
    expect(await screen.findByText('Enter a name (1-200 characters)')).toBeTruthy();
    expect(appended).toEqual([]);
  });
});

describe('edit', () => {
  beforeEach(() => jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID }));

  it('without new images sends no image_N and clears a field with empty string', async () => {
    await mount(<PartFormScreen />);
    expect(await screen.findByText('Choosing new photos replaces all current photos.')).toBeTruthy();
    expect(screen.getByTestId('part-image-0')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('part-form-description'), '');
    await fireEvent.press(screen.getByTestId('part-form-submit'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(keys().some((k) => k.startsWith('image_'))).toBe(false);
    expect(appended).toEqual(expect.arrayContaining([['description', ''], ['name', 'Brake pad']]));
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('with picked images sends them as the replacement set', async () => {
    pick(2);
    await mount(<PartFormScreen />);
    await fireEvent.press(await screen.findByTestId('part-image-add'));
    await screen.findByTestId('part-image-1');
    await fireEvent.press(screen.getByTestId('part-form-submit'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(keys().filter((k) => k.startsWith('image_'))).toEqual(['image_1', 'image_2']);
  });

  it('shows 413 as image too large', async () => {
    server.use(http.put(U(`/spare-parts/${ID}`), () => HttpResponse.json({ detail: 'x' }, { status: 413 })));
    await mount(<PartFormScreen />);
    await fireEvent.press(await screen.findByTestId('part-form-submit'));
    expect(await screen.findByTestId('part-form-error')).toHaveTextContent('Image too large (max 5 MB)');
  });
});
