import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { router, useLocalSearchParams } from 'expo-router';
import { API_BASE } from '@/src/config';
import { clearTokens, getTokens } from '@/src/api/client';
import { queryClient } from '@/src/api/queryClient';
import { server } from '@/test/msw/server';
import Login from '@/app/(auth)/login';
import { renderWithProviders } from '@/src/contexts/testUtils';

const me = { id: 1, name: 'Ravi', email: 'r@x.com', phone: '9999999999', role: 'user', status: 'active', is_verified: true };

const fill = async () => {
  await waitFor(() => expect(screen.getByTestId('login-email')).toBeTruthy());
  await fireEvent.changeText(screen.getByTestId('login-email'), 'r@x.com');
  await fireEvent.changeText(screen.getByTestId('login-password'), 'secret123');
  await fireEvent.press(screen.getByTestId('login-submit'));
};

beforeEach(async () => {
  await clearTokens();
  queryClient.clear();
  jest.clearAllMocks();
});

describe('Login', () => {
  it('200 stores tokens and routes home', async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ access_token: 'a1', refresh_token: 'r1', token_type: 'bearer' })),
      http.get(`${API_BASE}/users/me`, () => HttpResponse.json(me)),
    );
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/(tabs)/home'));
    expect(await getTokens()).toEqual({ access_token: 'a1', refresh_token: 'r1' });
  });

  it('clears tokens when /users/me fails after login', async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ access_token: 'a1', refresh_token: 'r1', token_type: 'bearer' })),
      http.get(`${API_BASE}/users/me`, () => HttpResponse.json({ detail: 'boom' }, { status: 400 })),
    );
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(screen.getByTestId('login-error')).toBeTruthy());
    expect(await getTokens()).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('401 shows the message', async () => {
    server.use(http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ detail: 'Invalid credentials' }, { status: 401 })));
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(screen.getByTestId('login-error')).toHaveTextContent('Invalid credentials'));
  });

  it('403 not verified resends the OTP and routes to verify-otp', async () => {
    const resend = jest.fn();
    server.use(
      http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ detail: 'User not verified' }, { status: 403 })),
      http.post(`${API_BASE}/auth/resend-otp`, () => {
        resend();
        return HttpResponse.json({ message: 'sent' }, { status: 202 });
      }),
    );
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/verify-otp?email=r%40x.com'));
    expect(resend).toHaveBeenCalledTimes(1);
  });

  it('403 inactive shows the support message', async () => {
    server.use(http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ detail: 'Account is inactive' }, { status: 403 })));
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() =>
      expect(screen.getByTestId('login-error')).toHaveTextContent('Account is inactive. Contact sales@2rueprice.com'),
    );
  });

  it('429 shows the rate limit message', async () => {
    server.use(http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ detail: 'slow' }, { status: 429 })));
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(screen.getByTestId('login-error')).toHaveTextContent(/Too many requests/));
  });

  it('honours a safe returnTo after login', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ returnTo: '/bike/3f2a9c1e-0000-4000-8000-000000000001' });
    server.use(
      http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ access_token: 'a1', refresh_token: 'r1', token_type: 'bearer' })),
      http.get(`${API_BASE}/users/me`, () => HttpResponse.json(me)),
    );
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/bike/3f2a9c1e-0000-4000-8000-000000000001'));
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
  });

  it('ignores an unsafe returnTo and keeps returnTo through the not-verified hop', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ returnTo: '/bike/abc' });
    server.use(
      http.post(`${API_BASE}/auth/login`, () => HttpResponse.json({ detail: 'User not verified' }, { status: 403 })),
      http.post(`${API_BASE}/auth/resend-otp`, () => HttpResponse.json({ message: 'sent' }, { status: 202 })),
    );
    await renderWithProviders(<Login />);
    await fill();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/verify-otp?email=r%40x.com&returnTo=%2Fbike%2Fabc'));
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
  });
});
