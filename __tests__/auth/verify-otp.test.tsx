import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { router, useLocalSearchParams } from 'expo-router';
import { API_BASE } from '@/src/config';
import { clearTokens } from '@/src/api/client';
import { server } from '@/test/msw/server';
import VerifyOtp from '@/app/(auth)/verify-otp';
import { renderWithProviders } from '@/src/contexts/testUtils';

beforeEach(async () => {
  await clearTokens();
  jest.clearAllMocks();
  (useLocalSearchParams as jest.Mock).mockReturnValue({ email: 'r@x.com' });
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
});

afterEach(() => {
  jest.useRealTimers();
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
});

describe('Verify OTP', () => {
  it('disables resend for 60 s after arrival and after each send', async () => {
    const resend = jest.fn();
    server.use(
      http.post(`${API_BASE}/auth/resend-otp`, () => {
        resend();
        return HttpResponse.json({ message: 'sent' }, { status: 202 });
      }),
    );
    await renderWithProviders(<VerifyOtp />);
    expect(screen.getByTestId('otp-resend-cooldown')).toHaveTextContent('Resend code in 60s');
    expect(screen.getByTestId('otp-resend').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('otp-resend'));
    expect(resend).not.toHaveBeenCalled();

    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(screen.getByTestId('otp-resend-cooldown')).toHaveTextContent('Resend code in 30s');

    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(screen.queryByTestId('otp-resend-cooldown')).toBeNull();
    expect(screen.getByTestId('otp-resend').props.accessibilityState.disabled).toBe(false);

    await fireEvent.press(screen.getByTestId('otp-resend'));
    await waitFor(() => expect(resend).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId('otp-resend-cooldown')).toHaveTextContent('Resend code in 60s'));
    expect(screen.getByTestId('otp-resend').props.accessibilityState.disabled).toBe(true);
  });

  it('rejects short codes and sends verify-otp on success', async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${API_BASE}/auth/verify-otp`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: 'ok' });
      }),
    );
    await renderWithProviders(<VerifyOtp />);
    await fireEvent.changeText(screen.getByTestId('otp-input'), '12');
    await fireEvent.press(screen.getByTestId('otp-submit'));
    expect(await screen.findByTestId('otp-error')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('otp-input'), '123456');
    await fireEvent.press(screen.getByTestId('otp-submit'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(body).toEqual({ email: 'r@x.com', 'verify-otp': '123456' });
  });
});
