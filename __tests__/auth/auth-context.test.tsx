import { Text } from 'react-native';
import { screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { API_BASE } from '@/src/config';
import { clearTokens, getTokens, setTokens } from '@/src/api/client';
import { queryClient } from '@/src/api/queryClient';
import { server } from '@/test/msw/server';
import { useAuth } from '@/src/contexts/AuthContext';
import { renderWithProviders } from '@/src/contexts/testUtils';

const me = { id: 1, name: 'Ravi', email: 'r@x.com', phone: '9999999999', role: 'user', status: 'active', is_verified: true };

function Probe() {
  const { status, user } = useAuth();
  return <Text testID="probe">{`${status}:${user?.name ?? ''}`}</Text>;
}

beforeEach(async () => {
  await clearTokens();
  queryClient.clear();
});

describe('AuthContext boot', () => {
  it('guest without tokens', async () => {
    await renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('guest:'));
  });

  it('restores the user from tokens', async () => {
    await setTokens({ access_token: 'a', refresh_token: 'r' });
    server.use(http.get(`${API_BASE}/users/me`, () => HttpResponse.json(me)));
    await renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('authed:Ravi'));
  });

  it('offline at restore keeps the tokens and stays authed', async () => {
    await setTokens({ access_token: 'a', refresh_token: 'r' });
    server.use(http.get(`${API_BASE}/users/me`, () => HttpResponse.error()));
    await renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('authed:'));
    expect(await getTokens()).toEqual({ access_token: 'a', refresh_token: 'r' });
  });

  it('5xx at restore keeps the tokens', async () => {
    await setTokens({ access_token: 'a', refresh_token: 'r' });
    server.use(http.get(`${API_BASE}/users/me`, () => HttpResponse.json({ detail: 'x' }, { status: 503 })));
    await renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('authed:'));
    expect(await getTokens()).not.toBeNull();
  });

  it('failed refresh clears tokens and becomes guest', async () => {
    await setTokens({ access_token: 'a', refresh_token: 'r' });
    server.use(
      http.get(`${API_BASE}/users/me`, () => HttpResponse.json({ detail: 'expired' }, { status: 401 })),
      http.post(`${API_BASE}/auth/refresh`, () => HttpResponse.json({ detail: 'bad' }, { status: 401 })),
    );
    await renderWithProviders(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('guest:'));
    expect(await getTokens()).toBeNull();
  });
});
