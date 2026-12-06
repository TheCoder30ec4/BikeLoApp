import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { addBikeImages, createBike, deleteBike, deleteBikeImage, getBike, listBikes, updateBike } from './bikes';
import { clearTokens } from './client';

const U = (p: string) => API_BASE + p;
beforeEach(() => clearTokens());

describe('bikes', () => {
  it('updateBike whitelists keys, drops undefined and images, url-encodes id', async () => {
    let body: unknown;
    let url = '';
    server.use(
      http.put(U('/bikes/:id'), async ({ request: r }) => {
        url = r.url;
        body = await r.json();
        return HttpResponse.json({});
      }),
    );
    await updateBike('a/b c', {
      price: 5,
      description: null,
      make: undefined,
      images: ['x'],
      id: 'zzz',
    } as never);
    expect(body).toEqual({ price: 5, description: null });
    expect(url).toBe(U('/bikes/a%2Fb%20c'));
  });

  it('createBike sends booleans as strings, ads key, mime from asset', async () => {
    let fd: unknown;
    server.use(
      http.post(U('/bikes/'), async ({ request: r }) => {
        fd = await r.formData();
        return HttpResponse.json({});
      }),
    );
    const appendSpy = jest.spyOn(FormData.prototype, 'append');
    await createBike({
      make: 'Honda',
      model_name: 'CB',
      year: 2020,
      km_driven: 100,
      ownership: 1,
      price: 50000,
      insurance: true,
      is_new: false,
      ads: true,
      images: [{ uri: 'content://x/1', name: 'p.png', type: 'image/png' }],
    });
    const calls = appendSpy.mock.calls;
    appendSpy.mockRestore();
    const map = Object.fromEntries(calls.map(([k, v]) => [k, v]));
    expect(map).toMatchObject({ insurance: 'true', is_new: 'false', ads: 'true', year: '2020', price: '50000' });
    expect(map.image_1).toEqual({ uri: 'content://x/1', name: 'p.png', type: 'image/png' });
    expect(map.description).toBeUndefined();
    expect(fd).toBeDefined();
  });

  it('createBike includes description, false booleans, no images', async () => {
    server.use(http.post(U('/bikes/'), () => HttpResponse.json({})));
    const spy = jest.spyOn(FormData.prototype, 'append');
    await createBike({
      make: 'H', model_name: 'M', description: 'd', year: 2020, km_driven: 0, ownership: 1, price: 1,
      insurance: false, is_new: true, ads: false, images: [],
    });
    const m = Object.fromEntries(spy.mock.calls.map(([k, v]) => [k, v]));
    spy.mockRestore();
    expect(m).toMatchObject({ description: 'd', insurance: 'false', is_new: 'true', ads: 'false', km_driven: '0' });
    expect(m.image_1).toBeUndefined();
  });

  it('updateBike keeps every whitelisted key when all are set', async () => {
    let body: Record<string, unknown> = {};
    server.use(http.put(U('/bikes/:id'), async ({ request: r }) => {
      body = (await r.json()) as Record<string, unknown>;
      return HttpResponse.json({});
    }));
    const all = { make: 'a', model_name: 'b', year: 1, km_driven: 2, ownership: 3, price: 4, insurance: false, is_new: false, description: null, is_ad: false };
    await updateBike('x', { ...all, bogus: 1 } as never);
    expect(body).toEqual(all);
  });

  it('reads and deletes', async () => {
    const seen: string[] = [];
    server.use(
      http.get(U('/bikes/'), () => HttpResponse.json([])),
      http.get(U('/bikes/:id'), ({ request: r }) => {
        seen.push(r.url);
        return HttpResponse.json({ id: 'a' });
      }),
      http.delete(U('/bikes/:id'), () => new HttpResponse(null, { status: 204 })),
      http.delete(U('/bikes/:id/images/:iid'), ({ params }) => HttpResponse.json({ iid: params.iid })),
      http.post(U('/bikes/:id/images'), () => HttpResponse.json({ ok: 1 })),
    );
    await expect(listBikes()).resolves.toEqual([]);
    await getBike('a?b');
    expect(seen[0]).toBe(U('/bikes/a%3Fb'));
    await expect(deleteBike('a')).resolves.toBeUndefined();
    await expect(deleteBikeImage('a', 7)).resolves.toEqual({ iid: '7' });
    await expect(addBikeImages('a', [{ uri: 'file:///1', name: 'a.jpg', type: 'image/jpeg' }])).resolves.toEqual({ ok: 1 });
  });
});
