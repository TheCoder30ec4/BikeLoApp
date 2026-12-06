import type { Bike, SparePart } from '@/src/api/types';
import {
  brandChips,
  brandKey,
  filterBikes,
  filterParts,
  sortBikes,
  sortParts,
} from '@/src/lib/filters';

const bike = (o: Partial<Bike>): Bike =>
  ({
    id: 'b',
    make: 'Yamaha',
    model_name: 'R15',
    year: 2020,
    km_driven: 10000,
    ownership: 1,
    price: 100000,
    insurance: true,
    is_new: false,
    description: null,
    is_ad: false,
    image_count: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: null,
    images: [],
    ...o,
  }) as Bike;

const part = (o: Partial<SparePart>): SparePart =>
  ({
    id: 'p',
    name: 'Brake pad',
    brand: null,
    compatible_models: null,
    price: 500,
    condition: null,
    description: null,
    is_available: true,
    image_count: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    images: [],
    ...o,
  }) as SparePart;

const bikes = [
  bike({ id: '1', make: 'Yamaha', model_name: 'R15', year: 2018, km_driven: 5000, ownership: 1, price: 90000, created_at: '2026-01-01T00:00:00Z' }),
  bike({ id: '2', make: ' honda ', model_name: 'Activa', year: 2022, km_driven: 30000, ownership: 3, price: 60000, created_at: '2026-03-01T00:00:00Z' }),
  bike({ id: '3', make: 'YAMAHA ', model_name: 'MT-15', year: 2020, km_driven: 15000, ownership: 2, price: 120000, created_at: '2026-02-01T00:00:00Z' }),
];

describe('brandKey and brandChips', () => {
  it('brandKey trims and lowercases, null safe', () => {
    expect(brandKey(' YAMAHA ')).toBe('yamaha');
    expect(brandKey(null)).toBe('');
    expect(brandKey(undefined)).toBe('');
  });

  it('dedupes case and whitespace variants into one chip with first-seen label', () => {
    const chips = brandChips([{ make: 'YAMAHA ' }, { make: 'Yamaha' }, { make: 'Honda' }]);
    expect(chips).toEqual([
      { key: 'honda', label: 'Honda', count: 1 },
      { key: 'yamaha', label: 'YAMAHA', count: 2 },
    ]);
  });

  it('skips null and empty brands', () => {
    const chips = brandChips([{ brand: null }, { brand: '  ' }, { brand: 'Bosch' }]);
    expect(chips).toEqual([{ key: 'bosch', label: 'Bosch', count: 1 }]);
  });
});

describe('filterBikes', () => {
  it('returns everything with empty filters', () => {
    expect(filterBikes(bikes, {})).toHaveLength(3);
  });

  it('matches q against make and model, case-folded', () => {
    expect(filterBikes(bikes, { q: 'mt-15' }).map((b) => b.id)).toEqual(['3']);
    expect(filterBikes(bikes, { q: 'YAMAHA' }).map((b) => b.id)).toEqual(['1', '3']);
  });

  it('filters by brand keys', () => {
    expect(filterBikes(bikes, { brands: ['yamaha'] }).map((b) => b.id)).toEqual(['1', '3']);
    expect(filterBikes(bikes, { brands: ['HONDA'] }).map((b) => b.id)).toEqual(['2']);
  });

  it('filters price range, year, km', () => {
    expect(filterBikes(bikes, { minPrice: 80000, maxPrice: 100000 }).map((b) => b.id)).toEqual(['1']);
    expect(filterBikes(bikes, { minYear: 2019 }).map((b) => b.id)).toEqual(['2', '3']);
    expect(filterBikes(bikes, { maxYear: 2018 }).map((b) => b.id)).toEqual(['1']);
    expect(filterBikes(bikes, { maxKm: 15000 }).map((b) => b.id)).toEqual(['1', '3']);
  });

  it('ownership is exact, and 3 means 3+', () => {
    expect(filterBikes(bikes, { ownership: 1 }).map((b) => b.id)).toEqual(['1']);
    expect(filterBikes(bikes, { ownership: 3 }).map((b) => b.id)).toEqual(['2']);
  });
});

describe('filterParts', () => {
  const parts = [
    part({ id: 'a', name: 'Brake pad', brand: 'Bosch', price: 500, is_available: true }),
    part({ id: 'b', name: 'Chain', brand: null, compatible_models: null, condition: null, description: null, price: 2000, is_available: false }),
    part({ id: 'c', name: 'Seat', brand: 'bosch ', compatible_models: 'R15, MT-15', price: 900, is_available: true }),
  ];

  it('is null-safe on optional text fields', () => {
    expect(filterParts(parts, { q: 'zzz' })).toEqual([]);
    expect(filterParts(parts, { q: 'chain' }).map((p) => p.id)).toEqual(['b']);
    expect(filterParts(parts, { q: 'r15' }).map((p) => p.id)).toEqual(['c']);
  });

  it('filters brands, price, availability', () => {
    expect(filterParts(parts, { brands: ['BOSCH'] }).map((p) => p.id)).toEqual(['a', 'c']);
    expect(filterParts(parts, { brands: ['bosch'] }).length).toBe(2);
    expect(filterParts(parts, { minPrice: 600, maxPrice: 1000 }).map((p) => p.id)).toEqual(['c']);
    expect(filterParts(parts, { availableOnly: true }).map((p) => p.id)).toEqual(['a', 'c']);
  });
});

describe('sortBikes and sortParts', () => {
  it('sorts by price asc and desc without mutating input', () => {
    const copy = [...bikes];
    expect(sortBikes(bikes, 'price_asc').map((b) => b.id)).toEqual(['2', '1', '3']);
    expect(sortBikes(bikes, 'price_desc').map((b) => b.id)).toEqual(['3', '1', '2']);
    expect(bikes).toEqual(copy);
    expect(sortBikes(bikes, 'price_asc')).not.toBe(bikes);
  });

  it('sorts by year and newest (created_at desc)', () => {
    expect(sortBikes(bikes, 'year_desc').map((b) => b.id)).toEqual(['2', '3', '1']);
    expect(sortBikes(bikes, 'year_asc').map((b) => b.id)).toEqual(['1', '3', '2']);
    expect(sortBikes(bikes, 'newest').map((b) => b.id)).toEqual(['2', '3', '1']);
  });

  it('parts: year sorts fall back to newest', () => {
    const parts = [
      part({ id: 'old', created_at: '2025-01-01T00:00:00Z', price: 1 }),
      part({ id: 'new', created_at: '2026-06-01T00:00:00Z', price: 5 }),
    ];
    expect(sortParts(parts, 'year_asc').map((p) => p.id)).toEqual(['new', 'old']);
    expect(sortParts(parts, 'year_desc').map((p) => p.id)).toEqual(['new', 'old']);
    expect(sortParts(parts, 'price_desc').map((p) => p.id)).toEqual(['new', 'old']);
    expect(sortParts(parts, 'price_asc').map((p) => p.id)).toEqual(['old', 'new']);
  });
});
