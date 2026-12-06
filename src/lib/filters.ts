import type { Bike, SparePart } from '@/src/api/types';

export type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'year_asc';

export interface BikeFilters {
  q?: string;
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  maxKm?: number;
  /** Exact owners count; 3 means 3+. */
  ownership?: number;
}

export interface PartFilters {
  q?: string;
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  availableOnly?: boolean;
}

export interface BrandChip {
  key: string;
  label: string;
  count: number;
}

export function brandKey(s: string | null | undefined): string {
  return (s ?? '').trim().toLowerCase();
}

export function brandChips(items: ({ make: string } | { brand: string | null })[]): BrandChip[] {
  const chips = new Map<string, BrandChip>();
  for (const item of items) {
    const raw = 'make' in item ? item.make : item.brand;
    const label = (raw ?? '').trim();
    const key = brandKey(label);
    if (!key) continue;
    const existing = chips.get(key);
    if (existing) existing.count += 1;
    else chips.set(key, { key, label, count: 1 });
  }
  return [...chips.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function matchesBrand(brand: string | null | undefined, brands: string[] | undefined): boolean {
  if (!brands || brands.length === 0) return true;
  return brands.map(brandKey).includes(brandKey(brand));
}

function inRange(value: number, min?: number, max?: number): boolean {
  if (min !== undefined && value < min) return false;
  if (max !== undefined && value > max) return false;
  return true;
}

function containsQuery(q: string | undefined, fields: (string | null | undefined)[]): boolean {
  const needle = (q ?? '').trim().toLowerCase();
  if (!needle) return true;
  return fields.some((f) => (f ?? '').toLowerCase().includes(needle));
}

export function filterBikes(bikes: Bike[], f: BikeFilters): Bike[] {
  return bikes.filter((b) => {
    if (!containsQuery(f.q, [b.make, b.model_name])) return false;
    if (!matchesBrand(b.make, f.brands)) return false;
    if (!inRange(b.price, f.minPrice, f.maxPrice)) return false;
    if (!inRange(b.year, f.minYear, f.maxYear)) return false;
    if (f.maxKm !== undefined && b.km_driven > f.maxKm) return false;
    if (f.ownership !== undefined) {
      if (f.ownership >= 3 ? b.ownership < f.ownership : b.ownership !== f.ownership) return false;
    }
    return true;
  });
}

export function filterParts(parts: SparePart[], f: PartFilters): SparePart[] {
  return parts.filter((p) => {
    if (!containsQuery(f.q, [p.name, p.brand, p.compatible_models, p.condition, p.description])) return false;
    if (!matchesBrand(p.brand, f.brands)) return false;
    if (!inRange(p.price, f.minPrice, f.maxPrice)) return false;
    if (f.availableOnly && !p.is_available) return false;
    return true;
  });
}

function newestFirst(a: { created_at: string }, b: { created_at: string }): number {
  return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
}

function sortByKey<T extends { price: number; year?: number; created_at: string }>(items: T[], s: SortKey): T[] {
  const copy = [...items];
  switch (s) {
    case 'price_asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'year_desc':
      return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || newestFirst(a, b));
    case 'year_asc':
      return copy.sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || newestFirst(a, b));
    case 'newest':
    default:
      return copy.sort(newestFirst);
  }
}

export function sortBikes(bikes: Bike[], s: SortKey): Bike[] {
  return sortByKey(bikes, s);
}

export function sortParts(parts: SparePart[], s: SortKey): SparePart[] {
  // Parts have no year: year_* fall back to newest.
  if (s === 'year_asc' || s === 'year_desc') return [...parts].sort(newestFirst);
  return sortByKey(parts, s);
}
