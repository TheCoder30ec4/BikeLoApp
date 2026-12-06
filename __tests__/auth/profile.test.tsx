import { Alert } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { router } from 'expo-router';
import { API_BASE } from '@/src/config';
import { clearTokens, getTokens, setTokens } from '@/src/api/client';
import { queryClient } from '@/src/api/queryClient';
import { server } from '@/test/msw/server';
import Profile from '@/app/(tabs)/profile';
import { renderWithProviders } from '@/src/contexts/testUtils';

const me = { id: 1, name: 'Ravi', email: 'r@x.com', phone: '9999999999', role: 'user', status: 'active', is_verified: true };

const pressAlertButton = async (style: "destructive" | "cancel") => {
  const call = (Alert.alert as jest.Mock).mock.calls.at(-1);
  await act(async () => {
    await call[2].find((b: { style?: string }) => b.style === style).onPress();
  });
};

beforeEach(async () => {
  await clearTokens();
  await setTokens({ access_token: 'a1', refresh_token: 'r1' });
  queryClient.clear();
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  server.use(http.get(`${API_BASE}/users/me`, () => HttpResponse.json(me)));
});

describe('Profile', () => {
  it('guest sees the login prompt', async () => {
    await clearTokens();
    await renderWithProviders(<Profile />);
    await fireEvent.press(await screen.findByTestId('profile-login'));
    expect(router.push).toHaveBeenCalledWith('/login?returnTo=%2F(tabs)%2Fprofile');
  });

  it('edits name and phone with PATCH', async () => {
    let body: unknown;
    server.use(
      http.patch(`${API_BASE}/users/me`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...me, name: 'Ravi K' });
      }),
    );
    await renderWithProviders(<Profile />);
    await waitFor(() => expect(screen.getByTestId('profile-name').props.value).toBe('Ravi'));
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Ravi K');
    await fireEvent.press(screen.getByTestId('profile-save'));
    await waitFor(() => expect(body).toEqual({ name: 'Ravi K', phone: '9999999999' }));
  });

  it('sign out calls /auth/logout, clears the cache and the tokens', async () => {
    let logoutBody: unknown;
    server.use(
      http.post(`${API_BASE}/auth/logout`, async ({ request }) => {
        logoutBody = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderWithProviders(<Profile />);
    await waitFor(() => expect(screen.getByTestId('profile-name').props.value).toBe('Ravi'));
    queryClient.setQueryData(['bikes'], [1]);
    await fireEvent.press(screen.getByTestId('profile-signout'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    await pressAlertButton('destructive');
    await waitFor(() => expect(screen.getByTestId('profile-login')).toBeTruthy());
    expect(logoutBody).toEqual({ refresh_token: 'r1' });
    expect(queryClient.getQueryData(['bikes'])).toBeUndefined();
    expect(await getTokens()).toBeNull();
  });

  it('cancelled sign out keeps the session', async () => {
    const logout = jest.fn();
    server.use(http.post(`${API_BASE}/auth/logout`, () => { logout(); return new HttpResponse(null, { status: 204 }); }));
    await renderWithProviders(<Profile />);
    await waitFor(() => expect(screen.getByTestId('profile-name').props.value).toBe('Ravi'));
    await fireEvent.press(screen.getByTestId('profile-signout'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    await pressAlertButton('cancel');
    await new Promise((r) => setTimeout(r, 20));
    expect(logout).not.toHaveBeenCalled();
    expect(await getTokens()).not.toBeNull();
  });

  it('delete account confirms, DELETEs /users/me, then signs out', async () => {
    const order: string[] = [];
    server.use(
      http.delete(`${API_BASE}/users/me`, () => { order.push('delete'); return HttpResponse.json({ message: 'deleted' }); }),
      http.post(`${API_BASE}/auth/logout`, () => { order.push('logout'); return new HttpResponse(null, { status: 204 }); }),
    );
    await renderWithProviders(<Profile />);
    await waitFor(() => expect(screen.getByTestId('profile-name').props.value).toBe('Ravi'));
    await fireEvent.press(screen.getByTestId('profile-delete'));
    expect(order).toEqual([]);
    await pressAlertButton('destructive');
    await waitFor(() => expect(screen.getByTestId('profile-login')).toBeTruthy());
    expect(order).toEqual(['delete', 'logout']);
    expect(await getTokens()).toBeNull();
  });

  it('delete 409 shows the message and keeps the session', async () => {
    server.use(http.delete(`${API_BASE}/users/me`, () => HttpResponse.json({ detail: 'Cannot delete the last admin' }, { status: 409 })));
    await renderWithProviders(<Profile />);
    await waitFor(() => expect(screen.getByTestId('profile-name').props.value).toBe('Ravi'));
    await fireEvent.press(screen.getByTestId('profile-delete'));
    await pressAlertButton('destructive');
    await waitFor(() => expect(screen.getByTestId('profile-error')).toHaveTextContent('Cannot delete the last admin'));
    expect(await getTokens()).not.toBeNull();
  });

  it('shows the Admin link only for admins', async () => {
    server.use(http.get(`${API_BASE}/users/me`, () => HttpResponse.json({ ...me, role: 'admin' })));
    await renderWithProviders(<Profile />);
    await fireEvent.press(await screen.findByTestId('profile-admin'));
    expect(router.push).toHaveBeenCalledWith('/admin');
  });
});
