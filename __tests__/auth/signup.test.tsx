import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { router } from 'expo-router';
import { API_BASE } from '@/src/config';
import { clearTokens } from '@/src/api/client';
import { server } from '@/test/msw/server';
import Signup from '@/app/(auth)/signup';
import { renderWithProviders } from '@/src/contexts/testUtils';

const fillAll = async (over: Partial<Record<'name' | 'email' | 'password' | 'phone', string>> = {}) => {
  const v = { name: 'Ravi', email: 'r@x.com', password: 'secret123', phone: '9999999999', ...over };
  for (const k of ['name', 'email', 'password', 'phone'] as const) await fireEvent.changeText(screen.getByTestId(`signup-${k}`), v[k]);
};

beforeEach(async () => {
  await clearTokens();
  jest.clearAllMocks();
});

describe('Signup', () => {
  it('sends exactly the four keys and goes to verify-otp', async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${API_BASE}/auth/signup`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: 'ok' }, { status: 201 });
      }),
    );
    await renderWithProviders(<Signup />);
    await waitFor(() => expect(screen.getByTestId('signup-name')).toBeTruthy());
    await fillAll();
    await fireEvent.press(screen.getByTestId('signup-submit'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/verify-otp?email=r%40x.com'));
    expect(Object.keys(body).sort()).toEqual(['email', 'name', 'password', 'phone']);
  });

  it('blocks bad input without calling the API', async () => {
    const hit = jest.fn();
    server.use(http.post(`${API_BASE}/auth/signup`, () => { hit(); return HttpResponse.json({}, { status: 201 }); }));
    await renderWithProviders(<Signup />);
    await waitFor(() => expect(screen.getByTestId('signup-name')).toBeTruthy());
    await fillAll({ name: '', email: 'nope', password: 'short', phone: '123' });
    await fireEvent.press(screen.getByTestId('signup-submit'));
    expect(await screen.findByText('Enter a valid email')).toBeTruthy();
    expect(screen.getByText('Password must be 8 to 72 characters')).toBeTruthy();
    expect(screen.getByText('Phone must be 7 to 20 characters')).toBeTruthy();
    expect(hit).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('shows a 409 message', async () => {
    server.use(http.post(`${API_BASE}/auth/signup`, () => HttpResponse.json({ detail: 'Email already registered' }, { status: 409 })));
    await renderWithProviders(<Signup />);
    await waitFor(() => expect(screen.getByTestId('signup-name')).toBeTruthy());
    await fillAll();
    await fireEvent.press(screen.getByTestId('signup-submit'));
    await waitFor(() => expect(screen.getByTestId('signup-error')).toHaveTextContent('Email already registered'));
  });
});
