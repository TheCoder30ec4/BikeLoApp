import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { API_BASE } from '@/src/config';
import { useAuth } from '@/src/contexts/AuthContext';
import AdminUsers from '@/app/admin/users';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/src/theme';
import { ToastProvider } from '@/src/components/ui';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

let client: QueryClient | undefined;
const cleanupClient = () => client?.clear();

const mount = (ui: React.ReactElement) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
  return render(
    <QueryClientProvider client={client}>
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialMode="light">
          <ToastProvider>{ui}</ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
};


jest.mock('@/src/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.setTimeout(20000);

const U = (p: string) => API_BASE + p;
const users = [
  { id: 1, name: 'Asha', email: 'asha@x.com', phone: '9876543210', role: 'admin', status: 'active', is_verified: true },
  { id: 2, name: 'Ravi', email: 'ravi@x.com', phone: '9123456780', role: 'user', status: 'active', is_verified: true },
];

afterEach(cleanupClient);
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({ status: 'authed', user: { id: 1, name: 'Asha', role: 'admin' }, isAdmin: true } as never);
  server.use(http.get(U('/users'), () => HttpResponse.json(users)));
});

describe('admin users', () => {
  it('status toggle PATCHes only status and hides self delete', async () => {
    let body: Record<string, unknown> = {};
    server.use(http.patch(U('/users/2'), async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ ...users[1], status: 'inactive' });
    }));
    await mount(<AdminUsers />);
    expect(await screen.findByTestId('user-row-1')).toBeTruthy();
    expect(screen.queryByTestId('user-delete-0')).toBeNull();
    expect(screen.getByTestId('user-delete-1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('user-status-toggle-1'));
    await waitFor(() => expect(body).toEqual({ status: 'inactive' }));
    expect(body).not.toHaveProperty('email');
    expect(body).not.toHaveProperty('password');
  });

  it('edit sheet PATCH body is name and phone only', async () => {
    let body: Record<string, unknown> = {};
    server.use(http.patch(U('/users/2'), async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ ...users[1], name: 'Ravi K' });
    }));
    await mount(<AdminUsers />);
    await fireEvent.press(await screen.findByTestId('user-edit-1'));
    await fireEvent.changeText(await screen.findByTestId('user-form-name'), 'Ravi K');
    await fireEvent.press(screen.getByTestId('user-form-submit'));
    await waitFor(() => expect(body).toEqual({ name: 'Ravi K', phone: '9123456780' }));
  });

  it('shows the server 409 detail and keeps the row unchanged', async () => {
    server.use(http.patch(U('/users/2'), () => HttpResponse.json({ detail: 'Cannot demote the last admin' }, { status: 409 })));
    await mount(<AdminUsers />);
    await fireEvent.press(await screen.findByTestId('user-role-1'));
    expect(await screen.findByText('Cannot demote the last admin')).toBeTruthy();
    expect(screen.getByTestId('user-status-toggle-1')).toHaveTextContent('Revoke access');
  });

  it('labels an inactive user Restore access', async () => {
    server.use(http.get(U('/users'), () => HttpResponse.json([users[0], { ...users[1], status: 'inactive' }])));
    await mount(<AdminUsers />);
    expect(await screen.findByTestId('user-status-toggle-1')).toHaveTextContent('Restore access');
  });

  it('delete confirm mentions submissions and deletes on confirm', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let deleted = false;
    server.use(http.delete(U('/users/2'), () => { deleted = true; return HttpResponse.json({ message: 'ok' }); }));
    await mount(<AdminUsers />);
    await fireEvent.press(await screen.findByTestId('user-delete-1'));
    const [, message, buttons] = spy.mock.calls[0];
    expect(message).toBe('Delete Ravi? Their submissions (sell listings and insurance requests) are deleted too. This cannot be undone.');
    buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    await waitFor(() => expect(deleted).toBe(true));
  });
});
