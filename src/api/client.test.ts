import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { ApiError, api, appendFile, clearTokens, getTokens, onSessionExpired, request, requestWithTotal, setTokens } from './client';

const U = (p: string) => API_BASE + p;

beforeEach(async () => {
  await clearTokens();
});

async function login(access = 'a1', refresh = 'r1') {
  await setTokens({ access_token: access, refresh_token: refresh });
}

describe('request basics', () => {
  it('204 and empty body resolve undefined', async () => {
    server.use(
      http.delete(U('/x'), () => new HttpResponse(null, { status: 204 })),
      http.get(U('/empty'), () => new HttpResponse('', { status: 200 })),
    );
    await expect(api.delete('/x')).resolves.toBeUndefined();
    await expect(api.get('/empty')).resolves.toBeUndefined();
  });

  it('JSON sets Content-Type, FormData does not', async () => {
    const seen: Record<string, string | null> = {};
    server.use(
      http.post(U('/j'), ({ request: r }) => {
        seen.json = r.headers.get('content-type');
        return HttpResponse.json({ ok: 1 });
      }),
      http.post(U('/f'), ({ request: r }) => {
        seen.form = r.headers.get('content-type');
        return HttpResponse.json({ ok: 1 });
      }),
    );
    await api.post('/j', { a: 1 });
    await api.postForm('/f', () => {
      const fd = new FormData();
      fd.append('a', '1');
      return fd;
    });
    expect(seen.json).toContain('application/json');
    expect(seen.form).toContain('multipart/form-data');
  });

  it('GET has no JSON content-type and drops undefined query', async () => {
    let url = '';
    let ct: string | null = 'x';
    server.use(
      http.get(U('/q'), ({ request: r }) => {
        url = r.url;
        ct = r.headers.get('content-type');
        return HttpResponse.json([]);
      }),
    );
    await api.get('/q', { query: { limit: 5, offset: undefined, f: true } });
    expect(url).toBe(U('/q?limit=5&f=true'));
    expect(ct).toBeNull();
  });

  it('adds Bearer only when auth is on and a token exists', async () => {
    await login();
    const auth: (string | null)[] = [];
    server.use(
      http.get(U('/p'), ({ request: r }) => {
        auth.push(r.headers.get('authorization'));
        return HttpResponse.json({});
      }),
    );
    await api.get('/p');
    await api.get('/p', { auth: false });
    expect(auth).toEqual(['Bearer a1', null]);
  });

  it('timeout throws ApiError(0, Network timeout)', async () => {
    server.use(
      http.get(U('/slow'), async () => {
        await new Promise((r) => setTimeout(r, 300));
        return HttpResponse.json({});
      }),
    );
    await expect(api.get('/slow', { timeoutMs: 20 })).rejects.toMatchObject({ status: 0, detail: 'Network timeout' });
  });

  it('network failure becomes ApiError(0)', async () => {
    server.use(http.get(U('/net'), () => HttpResponse.error()));
    const e = (await api.get('/net').catch((x: unknown) => x)) as ApiError;
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(0);
  });

  it('error bodies: string detail, array detail, Retry-After, non-JSON', async () => {
    server.use(
      http.get(U('/s'), () => HttpResponse.json({ detail: 'nope' }, { status: 409 })),
      http.get(U('/a'), () => HttpResponse.json({ detail: [{ loc: [], msg: 'bad field', type: 't' }] }, { status: 422 })),
      http.get(U('/r'), () => HttpResponse.json({ detail: 'slow' }, { status: 429, headers: { 'Retry-After': '30' } })),
      http.get(U('/t'), () => new HttpResponse('<html>', { status: 502 })),
      http.get(U('/ok'), () => new HttpResponse('not json', { status: 200 })),
    );
    await expect(api.get('/s')).rejects.toMatchObject({ status: 409, detail: 'nope' });
    await expect(api.get('/a')).rejects.toMatchObject({ status: 422, detail: 'bad field' });
    await expect(api.get('/r')).rejects.toMatchObject({ status: 429, retryAfter: 30 });
    await expect(api.get('/t')).rejects.toMatchObject({ status: 502, detail: '' });
    await expect(api.get('/ok')).rejects.toMatchObject({ detail: 'Invalid response from server' });
  });

  it('external signal aborts', async () => {
    server.use(http.get(U('/slow'), async () => {
      await new Promise((r) => setTimeout(r, 200));
      return HttpResponse.json({});
    }));
    const c = new AbortController();
    const p = request('GET', '/slow', { signal: c.signal });
    c.abort();
    await expect(p).rejects.toBeInstanceOf(ApiError);
    await expect(request('GET', '/slow', { signal: c.signal })).rejects.toBeInstanceOf(ApiError);
  });

  it('requestWithTotal reads X-Total-Count, falls back to length', async () => {
    server.use(
      http.get(U('/l1'), () => HttpResponse.json([1, 2], { headers: { 'X-Total-Count': '9' } })),
      http.get(U('/l2'), () => HttpResponse.json([1, 2])),
    );
    await expect(requestWithTotal('/l1')).resolves.toEqual({ items: [1, 2], total: 9 });
    await expect(requestWithTotal('/l2')).resolves.toEqual({ items: [1, 2], total: 2 });
  });

  it('appendFile appends an RN file part', () => {
    const fd = new FormData();
    const spy = jest.spyOn(fd, 'append');
    appendFile(fd, 'image_1', { uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' });
    expect(spy).toHaveBeenCalledWith('image_1', { uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' });
  });
});

describe('tokens', () => {
  it('persist in secure store and reload after cache drop', async () => {
    await login('A', 'R');
    expect(await getTokens()).toEqual({ access_token: 'A', refresh_token: 'R' });
    await clearTokens();
    expect(await getTokens()).toBeNull();
  });
});

describe('refresh', () => {
  function protectedRoute(counter: { n: number }) {
    return http.get(U('/me'), ({ request: r }) => {
      counter.n++;
      return r.headers.get('authorization') === 'Bearer a2'
        ? HttpResponse.json({ ok: true })
        : HttpResponse.json({ detail: 'expired' }, { status: 401 });
    });
  }

  it('3 parallel 401s trigger exactly one refresh and all retry', async () => {
    await login();
    const hits = { n: 0 };
    let refreshes = 0;
    server.use(
      protectedRoute(hits),
      http.post(U('/auth/refresh'), async ({ request: r }) => {
        refreshes++;
        expect(await r.json()).toEqual({ refresh_token: 'r1' });
        await new Promise((res) => setTimeout(res, 30));
        return HttpResponse.json({ access_token: 'a2', refresh_token: 'r2', token_type: 'bearer' });
      }),
    );
    const out = await Promise.all([api.get('/me'), api.get('/me'), api.get('/me')]);
    expect(out).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshes).toBe(1);
    expect(hits.n).toBe(6);
    expect(await getTokens()).toEqual({ access_token: 'a2', refresh_token: 'r2' });
  });

  it('refresh 401 clears tokens and emits sessionExpired', async () => {
    await login();
    const cb = jest.fn();
    const off = onSessionExpired(cb);
    server.use(
      protectedRoute({ n: 0 }),
      http.post(U('/auth/refresh'), () => HttpResponse.json({ detail: 'bad' }, { status: 401 })),
    );
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(cb).toHaveBeenCalledTimes(1);
    expect(await getTokens()).toBeNull();
    off();
  });

  it('refresh network error keeps tokens, no event', async () => {
    await login();
    const cb = jest.fn();
    const off = onSessionExpired(cb);
    server.use(protectedRoute({ n: 0 }), http.post(U('/auth/refresh'), () => HttpResponse.error()));
    await expect(api.get('/me')).rejects.toMatchObject({ status: 0 });
    expect(cb).not.toHaveBeenCalled();
    expect(await getTokens()).toEqual({ access_token: 'a1', refresh_token: 'r1' });
    off();
  });

  it('refresh 5xx keeps tokens, throws 5xx', async () => {
    await login();
    server.use(protectedRoute({ n: 0 }), http.post(U('/auth/refresh'), () => HttpResponse.json({ detail: 'x' }, { status: 503 })));
    await expect(api.get('/me')).rejects.toMatchObject({ status: 503 });
    expect(await getTokens()).not.toBeNull();
  });

  it('rebuilds the FormData factory on retry', async () => {
    await login();
    let refreshes = 0;
    server.use(
      http.post(U('/up'), ({ request: r }) =>
        r.headers.get('authorization') === 'Bearer a2' ? HttpResponse.json({ ok: 1 }) : HttpResponse.json({ detail: 'e' }, { status: 401 }),
      ),
      http.post(U('/auth/refresh'), () => {
        refreshes++;
        return HttpResponse.json({ access_token: 'a2', refresh_token: 'r2', token_type: 'bearer' });
      }),
    );
    const factory = jest.fn(() => {
      const fd = new FormData();
      fd.append('a', '1');
      return fd;
    });
    await api.postForm('/up', factory);
    expect(factory).toHaveBeenCalledTimes(2);
    expect(refreshes).toBe(1);
  });

  it('a retried request that 401s again is not refreshed twice', async () => {
    await login();
    let refreshes = 0;
    server.use(
      http.get(U('/always'), () => HttpResponse.json({ detail: 'no' }, { status: 401 })),
      http.post(U('/auth/refresh'), () => {
        refreshes++;
        return HttpResponse.json({ access_token: 'a2', refresh_token: 'r2', token_type: 'bearer' });
      }),
    );
    await expect(api.get('/always')).rejects.toMatchObject({ status: 401 });
    expect(refreshes).toBe(1);
  });

  it('auth routes never refresh', async () => {
    await login();
    let refreshes = 0;
    server.use(
      http.post(U('/auth/login'), () => HttpResponse.json({ detail: 'bad creds' }, { status: 401 })),
      http.post(U('/auth/logout'), () => HttpResponse.json({ detail: 'bad' }, { status: 401 })),
      http.post(U('/auth/refresh'), () => {
        refreshes++;
        return HttpResponse.json({ access_token: 'a2', refresh_token: 'r2', token_type: 'bearer' });
      }),
    );
    await expect(api.post('/auth/login', {})).rejects.toMatchObject({ status: 401, detail: 'bad creds' });
    await expect(api.post('/auth/logout', {})).rejects.toMatchObject({ status: 401 });
    expect(refreshes).toBe(0);
  });

  it('auth:false requests never refresh', async () => {
    await login();
    let refreshes = 0;
    server.use(
      http.get(U('/pub'), () => HttpResponse.json({ detail: 'no' }, { status: 401 })),
      http.post(U('/auth/refresh'), () => {
        refreshes++;
        return HttpResponse.json({});
      }),
    );
    await expect(api.get('/pub', { auth: false })).rejects.toMatchObject({ status: 401 });
    expect(refreshes).toBe(0);
  });

  it('guest 401 does not refresh', async () => {
    let refreshes = 0;
    server.use(
      http.get(U('/me'), () => HttpResponse.json({ detail: 'no' }, { status: 401 })),
      http.post(U('/auth/refresh'), () => {
        refreshes++;
        return HttpResponse.json({});
      }),
    );
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(refreshes).toBe(0);
  });
});
