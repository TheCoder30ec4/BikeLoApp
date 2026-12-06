import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { clearTokens } from './client';
import { createUser, deleteUser, listUsers, updateUser } from './users';
import { deleteMe, getMe, updateMe } from './me';

const U = (p: string) => API_BASE + p;
beforeEach(() => clearTokens());

describe('users', () => {
  it('updateUser PATCHes and strips email/password', async () => {
    let method = '';
    let body: unknown;
    server.use(
      http.all(U('/users/:id'), async ({ request: r }) => {
        method = r.method;
        body = await r.json();
        return HttpResponse.json({ id: 3 });
      }),
    );
    await updateUser(3, { name: 'N', role: 'admin', email: 'a@b.c', password: 'x', phone: undefined } as never);
    expect(method).toBe('PATCH');
    expect(body).toEqual({ name: 'N', role: 'admin' });
  });

  it('updateUser keeps phone/status, omits undefined, drops unknown keys', async () => {
    let body: unknown;
    server.use(http.patch(U('/users/:id'), async ({ request: r }) => {
      body = await r.json();
      return HttpResponse.json({ id: 3 });
    }));
    await updateUser(3, { phone: '1234567', status: 'inactive', name: undefined, id: 9 } as never);
    expect(body).toEqual({ phone: '1234567', status: 'inactive' });
  });

  it('updateMe keeps phone only when name undefined', async () => {
    let body: unknown;
    server.use(http.patch(U('/users/me'), async ({ request: r }) => {
      body = await r.json();
      return HttpResponse.json({ id: 1 });
    }));
    await updateMe({ phone: '1234567' });
    expect(body).toEqual({ phone: '1234567' });
  });

  it('list, create, delete', async () => {
    server.use(
      http.get(U('/users'), () => HttpResponse.json([])),
      http.post(U('/users'), () => HttpResponse.json({ id: 1 })),
      http.delete(U('/users/:id'), () => HttpResponse.json({ message: 'ok' })),
    );
    await expect(listUsers()).resolves.toEqual([]);
    await expect(createUser({ name: 'a', email: 'e', password: 'p', phone: '1' })).resolves.toEqual({ id: 1 });
    await expect(deleteUser(2)).resolves.toEqual({ message: 'ok' });
  });

  it('me module sends only name/phone with PATCH', async () => {
    let body: unknown;
    server.use(
      http.get(U('/users/me'), () => HttpResponse.json({ id: 1 })),
      http.patch(U('/users/me'), async ({ request: r }) => {
        body = await r.json();
        return HttpResponse.json({ id: 1 });
      }),
      http.delete(U('/users/me'), () => HttpResponse.json({ message: 'gone' })),
    );
    await getMe();
    await updateMe({ name: 'N', phone: undefined, role: 'admin' } as never);
    expect(body).toEqual({ name: 'N' });
    await expect(deleteMe()).resolves.toEqual({ message: 'gone' });
  });
});
