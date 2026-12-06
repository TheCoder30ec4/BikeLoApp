import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { clearTokens } from './client';
import { forgotPassword, login, logout, resendOtp, resetPassword, signup, verifyOtp } from './auth';

const U = (p: string) => API_BASE + p;
beforeEach(() => clearTokens());

function capture(path: string, status = 200) {
  const out: { body?: unknown; auth?: string | null } = {};
  server.use(
    http.post(U(path), async ({ request: r }) => {
      out.auth = r.headers.get('authorization');
      const t = await r.text();
      out.body = t ? JSON.parse(t) : undefined;
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json({ message: 'ok' }, { status });
    }),
  );
  return out;
}

describe('auth bodies', () => {
  it('signup sends exactly 4 keys', async () => {
    const out = capture('/auth/signup', 201);
    await signup({ name: 'A', email: 'a@b.c', password: 'password1', phone: '1234567', extra: 1 } as never);
    expect(Object.keys(out.body as object).sort()).toEqual(['email', 'name', 'password', 'phone']);
  });
  it('login', async () => {
    const out = capture('/auth/login');
    await login({ email: 'a@b.c', password: 'p' });
    expect(out.body).toEqual({ email: 'a@b.c', password: 'p' });
  });
  it('verify-otp uses the hyphenated key', async () => {
    const out = capture('/auth/verify-otp');
    await verifyOtp('a@b.c', '1234');
    expect(out.body).toEqual({ email: 'a@b.c', 'verify-otp': '1234' });
  });
  it('resend, forgot, reset, logout', async () => {
    const a = capture('/auth/resend-otp', 202);
    const b = capture('/auth/forgot-password');
    const c = capture('/auth/reset-password');
    const d = capture('/auth/logout', 204);
    await resendOtp('a@b.c');
    await forgotPassword('a@b.c');
    await resetPassword({ email: 'a@b.c', 'verify-otp': '123456', new_password: 'newpass12' });
    await expect(logout('rt')).resolves.toBeUndefined();
    expect(a.body).toEqual({ email: 'a@b.c' });
    expect(b.body).toEqual({ email: 'a@b.c' });
    expect(c.body).toEqual({ email: 'a@b.c', 'verify-otp': '123456', new_password: 'newpass12' });
    expect(d.body).toEqual({ refresh_token: 'rt' });
  });
});
