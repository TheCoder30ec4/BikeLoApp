import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { clearTokens, getTokens, onSessionExpired, setTokens } from '@/src/api/client';
import * as authApi from '@/src/api/auth';
import { getMe } from '@/src/api/me';
import { queryClient } from '@/src/api/queryClient';
import { qk } from '@/src/api/queryKeys';
import type { Me } from '@/src/api/types';
import { useToast } from '@/src/components/ui';
import { safeReturnTo } from './returnTo';

export type AuthStatus = 'restoring' | 'guest' | 'authed';

interface AuthValue {
  status: AuthStatus;
  user: Me | null;
  isAdmin: boolean;
  signIn(email: string, password: string): Promise<Me>;
  signOut(opts?: { confirm?: boolean }): Promise<boolean>;
  refreshUser(): Promise<void>;
  requireAuth(returnTo: string): boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

const confirmSignOut = () =>
  new Promise<boolean>((resolve) => {
    Alert.alert(
      'Sign out',
      'Do you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Sign out', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [user, setUser] = useState<Me | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;

  const applyUser = useCallback((me: Me) => {
    queryClient.setQueryData(qk.me, me);
    setUser(me);
    setStatus('authed');
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const tokens = await getTokens();
      if (!alive) return;
      if (!tokens) {
        setStatus('guest');
        return;
      }
      try {
        const me = await getMe();
        if (alive) applyUser(me);
      } catch {
        if (!alive) return;
        // Tokens are cleared only by the client when the refresh itself fails.
        const still = await getTokens();
        if (!alive) return;
        if (still) {
          setUser(queryClient.getQueryData<Me>(qk.me) ?? null);
          setStatus('authed');
        } else {
          setStatus('guest');
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [applyUser]);

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null);
        setStatus('guest');
        queryClient.clear();
        toastRef.current.show('Session expired. Please log in again.', 'info');
        router.replace('/login');
      }),
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const t = await authApi.login({ email, password });
      await setTokens({ access_token: t.access_token, refresh_token: t.refresh_token });
      try {
        const me = await getMe();
        applyUser(me);
        return me;
      } catch (e) {
        await clearTokens();
        throw e;
      }
    },
    [applyUser],
  );

  const signOut = useCallback(async (opts?: { confirm?: boolean }) => {
    if (opts?.confirm && !(await confirmSignOut())) return false;
    const tokens = await getTokens();
    if (tokens) {
      try {
        await authApi.logout(tokens.refresh_token);
      } catch {
        // server-side logout is best effort
      }
    }
    queryClient.clear();
    await clearTokens();
    setUser(null);
    setStatus('guest');
    return true;
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await getMe();
    applyUser(me);
  }, [applyUser]);

  const requireAuth = useCallback((returnTo: string) => {
    if (statusRef.current === 'authed') return true;
    if (statusRef.current === 'guest') router.push(`/login?returnTo=${encodeURIComponent(safeReturnTo(returnTo))}` as never);
    return false;
  }, []);

  const value = useMemo(
    () => ({ status, user, isAdmin: user?.role === 'admin', signIn, signOut, refreshUser, requireAuth }),
    [status, user, signIn, signOut, refreshUser, requireAuth],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
