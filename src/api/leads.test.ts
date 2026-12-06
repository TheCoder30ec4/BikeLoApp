import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { clearTokens } from './client';
import { captureLead } from './leads';
import { createSellListing, listSellListings } from './sellListings';
import { createInsuranceRequest, documentUrl, downloadDocument, listInsuranceRequests } from './insurance';
import { listParts, getPart, createPart, updatePart, deletePart } from './parts';
import * as FS from 'expo-file-system/legacy';

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  downloadAsync: jest.fn(),
}));

const U = (p: string) => API_BASE + p;
beforeEach(() => clearTokens());

describe('leads, sell, insurance, parts', () => {
  it('captureLead posts body as given', async () => {
    let body: unknown;
    server.use(
      http.post(U('/leads/capture'), async ({ request: r }) => {
        body = await r.json();
        return HttpResponse.json({ message: 'ok' }, { status: 202 });
      }),
    );
    await captureLead({ name: 'A', phone: '1234567', bike_id: 'b1' });
    expect(body).toEqual({ name: 'A', phone: '1234567', bike_id: 'b1' });
  });

  it('captureLead builds the body explicitly and drops extra keys', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(U('/leads/capture'), async ({ request: r }) => {
        bodies.push(await r.json());
        return HttpResponse.json({ message: 'ok' }, { status: 202 });
      }),
    );
    await captureLead({ name: 'A', phone: '1234567', message: 'hi', part_id: 'p1', email: 'x@y.z' } as never);
    await captureLead({ name: 'A', phone: '1234567', bike_id: 'b1', part_id: 'p1' } as never);
    expect(bodies[0]).toEqual({ name: 'A', phone: '1234567', message: 'hi', part_id: 'p1' });
    expect(bodies[1]).toEqual({ name: 'A', phone: '1234567', bike_id: 'b1' });
  });

  it('sell listings create and list with total', async () => {
    let url = '';
    server.use(
      http.post(U('/sell-listings/'), () => HttpResponse.json({ id: 1 })),
      http.get(U('/sell-listings/'), ({ request: r }) => {
        url = r.url;
        return HttpResponse.json([{ id: 1 }], { headers: { 'X-Total-Count': '41' } });
      }),
    );
    await createSellListing({
      model: 'm', year: 2020, no_of_owners: 1, insurance_available: true, finance_hypothecation: false, original_rc_available: true,
    });
    await expect(listSellListings({ limit: 20, offset: 20 })).resolves.toEqual({ items: [{ id: 1 }], total: 41 });
    expect(url).toBe(U('/sell-listings/?limit=20&offset=20'));
  });

  it('insurance multipart trims+uppercases registration_no', async () => {
    server.use(http.post(U('/sell-bikes/'), () => HttpResponse.json({ id: 1 })));
    const spy = jest.spyOn(FormData.prototype, 'append');
    await createInsuranceRequest({
      vehicle_type: 'existing', registration_no: ' ts09ab1234 ', brand: 'b', model: 'm', year: 2020,
      rc_card: { uri: 'file:///rc.pdf', name: 'rc.pdf', type: 'application/pdf' },
    });
    await createInsuranceRequest({
      vehicle_type: 'new', brand: 'b', model: 'm', year: 2024, ex_showroom: 90000,
      invoice: { uri: 'file:///i.jpg', name: 'i.jpg', type: 'image/jpeg' },
    });
    const m = spy.mock.calls.map(([k, v]) => [k, v]);
    spy.mockRestore();
    expect(m).toContainEqual(['registration_no', 'TS09AB1234']);
    expect(m).toContainEqual(['ex_showroom', '90000']);
    expect(m.map((x) => x[0])).toEqual(expect.arrayContaining(['rc_card', 'invoice']));
  });

  it('insurance list and document download', async () => {
    server.use(http.get(U('/sell-bikes/'), () => HttpResponse.json([], { headers: { 'X-Total-Count': '0' } })));
    await expect(listInsuranceRequests()).resolves.toEqual({ items: [], total: 0 });
    expect(documentUrl(5, 'rc_card')).toBe(U('/sell-bikes/5/documents/rc_card'));
    const dl = FS.downloadAsync as jest.Mock;
    dl.mockResolvedValueOnce({ status: 200, uri: 'file:///cache/x' });
    await expect(downloadDocument(5, 'invoice')).resolves.toBe('file:///cache/x');
    expect(dl).toHaveBeenCalledWith(U('/sell-bikes/5/documents/invoice'), 'file:///cache/sell-bike-5-invoice', { headers: {} });
    dl.mockRejectedValueOnce(new Error('offline'));
    await expect(downloadDocument(5, 'invoice')).rejects.toMatchObject({ status: 0, detail: 'offline' });
    dl.mockResolvedValueOnce({ status: 404, uri: '' });
    await expect(downloadDocument(5, 'invoice')).rejects.toMatchObject({ status: 404 });
  });

  it('parts send only defined keys', async () => {
    server.use(
      http.get(U('/spare-parts/'), () => HttpResponse.json([])),
      http.get(U('/spare-parts/:id'), () => HttpResponse.json({ id: 'p' })),
      http.post(U('/spare-parts/'), () => HttpResponse.json({ id: 'p' })),
      http.put(U('/spare-parts/:id'), () => HttpResponse.json({ id: 'p' })),
      http.delete(U('/spare-parts/:id'), () => new HttpResponse(null, { status: 204 })),
    );
    await listParts();
    await getPart('p');
    const spy = jest.spyOn(FormData.prototype, 'append');
    await createPart({ name: 'Chain', price: 0, is_available: false, images: [{ uri: 'file:///a', name: 'a.png', type: 'image/png' }] });
    const c = spy.mock.calls.map((x) => x[0]);
    spy.mockClear();
    await updatePart('p', { brand: 'X', price: 0, condition: 'new', description: 'd', compatible_models: 'm' });
    const u = spy.mock.calls.map((x) => x[0]);
    spy.mockRestore();
    expect(c).toEqual(['name', 'price', 'is_available', 'image_1']);
    expect(u).toEqual(['brand', 'compatible_models', 'price', 'condition', 'description']);
    await expect(deletePart('p')).resolves.toBeUndefined();
  });
});
