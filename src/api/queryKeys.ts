import type { ListParams } from './types';

export const qk = {
  me: ['me'] as const,
  bikes: ['bikes'] as const,
  bike: (id: string) => ['bike', id] as const,
  parts: ['parts'] as const,
  part: (id: string) => ['part', id] as const,
  users: ['users'] as const,
  sellListings: (p: ListParams) => ['sellListings', p] as const,
  insurance: (p: ListParams) => ['insurance', p] as const,
};
