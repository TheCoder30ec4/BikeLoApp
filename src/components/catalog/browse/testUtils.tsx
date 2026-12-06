import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { ThemeProvider } from '@/src/theme';
import { API_BASE } from '@/src/config';
import { server } from '@/test/msw/server';
import type { Bike, SparePart } from '@/src/api/types';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export const renderScreen = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider initialMode="light">
        <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
};

export const makeBike = (o: Partial<Bike> = {}): Bike => ({
  id: 'b-1',
  make: 'Honda',
  model_name: 'Activa',
  year: 2020,
  km_driven: 12000,
  ownership: 1,
  price: 38000,
  insurance: true,
  is_new: false,
  description: null,
  is_ad: false,
  image_count: 0,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: null,
  images: [],
  ...o,
});

export const makePart = (o: Partial<SparePart> = {}): SparePart => ({
  id: 'p-1',
  name: 'Brake pad',
  brand: 'Bosch',
  compatible_models: null,
  price: 450,
  condition: null,
  description: null,
  is_available: true,
  image_count: 0,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
  images: [],
  ...o,
});

export const serveBikes = (bikes: Bike[]) => server.use(http.get(`${API_BASE}/bikes/`, () => HttpResponse.json(bikes)));
export const serveParts = (parts: SparePart[]) => server.use(http.get(`${API_BASE}/spare-parts/`, () => HttpResponse.json(parts)));
