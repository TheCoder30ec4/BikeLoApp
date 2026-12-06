import { cacheDirectory, downloadAsync } from 'expo-file-system/legacy';
import { API_BASE } from '@/src/config';
import { ApiError, api, appendFile, getTokens, requestWithTotal } from './client';
import type { DocumentKind, InsuranceInput, InsuranceRequest, ListParams, Paged } from './types';

export const createInsuranceRequest = (i: InsuranceInput) =>
  api.postForm<InsuranceRequest>('/sell-bikes/', () => {
    const fd = new FormData();
    fd.append('vehicle_type', i.vehicle_type);
    fd.append('brand', i.brand);
    fd.append('model', i.model);
    fd.append('year', String(i.year));
    if (i.vehicle_type === 'new') {
      fd.append('ex_showroom', String(i.ex_showroom));
      appendFile(fd, 'invoice', i.invoice);
    } else {
      fd.append('registration_no', i.registration_no.trim().toUpperCase());
      appendFile(fd, 'rc_card', i.rc_card);
    }
    return fd;
  });

export const listInsuranceRequests = (p: ListParams = {}): Promise<Paged<InsuranceRequest>> =>
  requestWithTotal<InsuranceRequest>('/sell-bikes/', { query: { limit: p.limit, offset: p.offset } });

export const documentUrl = (id: number, kind: DocumentKind): string =>
  `${API_BASE}/sell-bikes/${encodeURIComponent(String(id))}/documents/${kind}`;

/**
 * Downloads a protected document with the Bearer header; returns the local file uri.
 * Bypasses client.ts, so there is no 401 refresh/retry here: callers should expect a 401 ApiError on an expired token.
 */
export async function downloadDocument(id: number, kind: DocumentKind): Promise<string> {
  const tokens = await getTokens();
  const headers: Record<string, string> = tokens ? { Authorization: `Bearer ${tokens.access_token}` } : {};
  const dest = `${cacheDirectory ?? ''}sell-bike-${id}-${kind}`;
  let res: Awaited<ReturnType<typeof downloadAsync>>;
  try {
    res = await downloadAsync(documentUrl(id, kind), dest, { headers });
  } catch (e) {
    throw new ApiError(0, e instanceof Error && e.message ? e.message : 'Download failed', { raw: e });
  }
  if (res.status < 200 || res.status >= 300) {
    throw new ApiError(res.status, '', { raw: res });
  }
  return res.uri;
}
