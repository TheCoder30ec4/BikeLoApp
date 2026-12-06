import { api, requestWithTotal } from './client';
import type { ListParams, Paged, SellListing, SellListingBody } from './types';

export const createSellListing = (b: SellListingBody) => api.post<SellListing>('/sell-listings/', b);
export const listSellListings = (p: ListParams = {}): Promise<Paged<SellListing>> =>
  requestWithTotal<SellListing>('/sell-listings/', { query: { limit: p.limit, offset: p.offset } });
