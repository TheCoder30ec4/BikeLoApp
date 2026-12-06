import React from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { ThemeProvider } from '@/src/theme';
import { ToastProvider } from '@/src/components/ui';
import BikeFormScreen from '@/app/admin/bike-form';
import AdminBikes from '@/app/admin/bikes';

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const ID = '3f2b8c1e-5a4d-4e7f-9a10-0123456789ab';
const U = (p: string) => API_BASE + p;
const img = (id: number) => ({ id, url: `/static/bikes/1/${id}.jpg`, created_at: '2024-01-01T00:00:00Z' });
const mkBike = (n: number, over: Record<string, unknown> = {}) => ({
  id: ID, make: 'Royal Enfield', model_name: 'Classic 350', year: 2020, km_driven: 12000, ownership: 1,
  price: 150000, insurance: true, is_new: false, description: null, is_ad: false, image_count: n,
  created_at: '2024-01-01T00:00:00Z', updated_at: null,
  images: Array.from({ length: n }, (_, i) => img(i + 1)), ...over,
});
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

const picker = jest.mocked(ImagePicker);
const asset = (n: number) => ({ uri: `file:///tmp/p${n}.png`, fileName: `p${n}.png`, mimeType: 'image/png', fileSize: 1000 });
const pick = (...a: object[]) => picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: a } as never);
const fill = async (id: string, v: string) => fireEvent.changeText(await screen.findByTestId(id), v);

const serveBike = (n: number) => server.use(http.get(U(`/bikes/${ID}`), () => HttpResponse.json(mkBike(n))));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  picker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true } as never);
});

describe('admin bike form', () => {
  it('create sends multipart with image_1..', async () => {
    let fd: FormData | undefined;
    server.use(http.post(U('/bikes/'), async ({ request }) => ((fd = (await request.formData()) as never), HttpResponse.json(mkBike(1)))));
    pick(asset(1), asset(2));
    await mount(<BikeFormScreen />);
    await fill('bike-form-make', 'Honda');
    await fill('bike-form-model-name', 'CB');
    await fill('bike-form-year', '2019');
    await fill('bike-form-km-driven', '500');
    await fill('bike-form-ownership', '1');
    await fill('bike-form-price', '90000');
    await fireEvent.press(screen.getByTestId('bike-form-submit'));
    expect(await screen.findByText('Add at least one photo')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('bike-image-add'));
    expect(await screen.findByTestId('bike-image-1')).toBeTruthy();
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: false, quality: 0.7, allowsMultipleSelection: true, selectionLimit: 6 }),
    );
    await fireEvent.press(screen.getByTestId('bike-form-submit'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(fd!.get('make')).toBe('Honda');
    expect(fd!.get('price')).toBe('90000');
    expect(fd!.get('ads')).toBe('false');
    expect(fd!.has('image_1')).toBe(true);
    expect(fd!.has('image_2')).toBe(true);
  });

  it('edit sends JSON with only whitelisted keys', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(2);
    let body: Record<string, unknown> = {};
    server.use(http.put(U(`/bikes/${ID}`), async ({ request }) => ((body = (await request.json()) as never), HttpResponse.json(mkBike(2)))));
    await mount(<BikeFormScreen />);
    await fill('bike-form-price', '160000');
    await fireEvent.press(screen.getByTestId('bike-form-submit'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(body.price).toBe(160000);
    expect(Object.keys(body).every((k) => ['make', 'model_name', 'year', 'km_driven', 'ownership', 'price', 'insurance', 'is_new', 'description', 'is_ad'].includes(k))).toBe(true);
    expect(body).not.toHaveProperty('images');
    expect(body).not.toHaveProperty('id');
  });

  it('delete is blocked on the last image, works otherwise', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(1);
    const calls: string[] = [];
    server.use(http.delete(U(`/bikes/${ID}/images/:imageId`), ({ params }) => (calls.push(String(params.imageId)), HttpResponse.json(mkBike(1)))));
    const alert = jest.spyOn(Alert, 'alert');
    await mount(<BikeFormScreen />);
    await fireEvent.press(await screen.findByTestId('bike-image-delete-0'));
    expect(await screen.findByText('A bike needs at least one photo')).toBeTruthy();
    expect(alert).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  it('delete with 2 images confirms then calls DELETE', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(2);
    const calls: string[] = [];
    server.use(http.delete(U(`/bikes/${ID}/images/:imageId`), ({ params }) => (calls.push(String(params.imageId)), HttpResponse.json(mkBike(1)))));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, btns) => btns?.find((b) => b.style === 'destructive')?.onPress?.());
    await mount(<BikeFormScreen />);
    await fireEvent.press(await screen.findByTestId('bike-image-delete-1'));
    await waitFor(() => expect(calls).toEqual(['2']));
    expect(alert).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId('bike-image-count')).toHaveTextContent('1/6'));
  });

  it('add respects the 6 limit via selectionLimit and hides at 6', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(4);
    let fd: FormData | undefined;
    server.use(http.post(U(`/bikes/${ID}/images`), async ({ request }) => ((fd = (await request.formData()) as never), HttpResponse.json(mkBike(6)))));
    pick(asset(1), asset(2));
    await mount(<BikeFormScreen />);
    expect(await screen.findByTestId('bike-image-count')).toHaveTextContent('4/6');
    await fireEvent.press(screen.getByTestId('bike-image-add'));
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(expect.objectContaining({ selectionLimit: 2 }));
    await waitFor(() => expect(screen.getByTestId('bike-image-count')).toHaveTextContent('6/6'));
    expect(fd!.has('image_2')).toBe(true);
    expect(screen.queryByTestId('bike-image-add')).toBeNull();
  });

  it('an existing ad keeps exactly 1 photo: no add button, note shown', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    server.use(http.get(U(`/bikes/${ID}`), () => HttpResponse.json(mkBike(1, { is_ad: true }))));
    await mount(<BikeFormScreen />);
    expect(await screen.findByTestId('bike-image-count')).toHaveTextContent('1/1');
    expect(screen.getByTestId('bike-form-ad-note')).toBeTruthy();
    expect(screen.queryByTestId('bike-image-add')).toBeNull();
  });

  it('a new ad needs exactly 1 photo and picks at most 1', async () => {
    const posted = jest.fn();
    server.use(http.post(U('/bikes/'), () => (posted(), HttpResponse.json(mkBike(1)))));
    pick(asset(1));
    await mount(<BikeFormScreen />);
    await fireEvent(await screen.findByTestId('bike-form-is-ad'), 'valueChange', true);
    await fireEvent.press(screen.getByTestId('bike-image-add'));
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(expect.objectContaining({ selectionLimit: 1 }));
    expect(await screen.findByTestId('bike-image-count')).toHaveTextContent('1/1');
    expect(screen.queryByTestId('bike-image-add')).toBeNull();
    expect(posted).not.toHaveBeenCalled();
  });

  it('shows 413 as Image too large (max 5 MB)', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(1);
    server.use(http.post(U(`/bikes/${ID}/images`), () => HttpResponse.json({ detail: 'Request Entity Too Large' }, { status: 413 })));
    pick(asset(1));
    await mount(<BikeFormScreen />);
    await fireEvent.press(await screen.findByTestId('bike-image-add'));
    expect(await screen.findByText('Image too large (max 5 MB)')).toBeTruthy();
  });

  it('rejects oversize picks client-side', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
    serveBike(1);
    pick({ ...asset(1), fileSize: 6 * 1024 * 1024 });
    await mount(<BikeFormScreen />);
    await fireEvent.press(await screen.findByTestId('bike-image-add'));
    expect(await screen.findByText('Image too large (max 5 MB)')).toBeTruthy();
  });
});

describe('admin bikes list', () => {
  it('lists with price, navigates, deletes after confirm', async () => {
    let deleted = false;
    server.use(
      http.get(U('/bikes/'), () => HttpResponse.json(deleted ? [] : [mkBike(1)])),
      http.delete(U(`/bikes/${ID}`), () => ((deleted = true), new HttpResponse(null, { status: 204 }))),
    );
    jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, btns) => btns?.find((b) => b.style === 'destructive')?.onPress?.());
    await mount(<AdminBikes />);
    expect(await screen.findByText('₹ 1,50,000/-')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('admin-bike-add'));
    expect(router.push).toHaveBeenCalledWith('/admin/bike-form');
    await fireEvent.press(screen.getByTestId('admin-bike-row-0'));
    expect(router.push).toHaveBeenCalledWith(`/admin/bike-form?id=${ID}`);
    await fireEvent.press(screen.getByTestId('admin-bike-delete-0'));
    expect(await screen.findByText('No bikes yet')).toBeTruthy();
  });
});
