import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authApi } from '@/api/auth';

interface AuthContextProps {
  isLoading: boolean;
  userRole: 'user' | 'admin' | null;
  userName: string | null;
  isAuthenticated: boolean;
  signIn: (accessToken: string, refreshToken: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextProps>({} as AuthContextProps);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<'user' | 'admin' | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      const token = await SecureStore.getItemAsync('access_token');
      if (token) {
        const user = await authApi.me();
        setUserRole(user.role || 'user');
        setUserName(user.name || null);
      }
    } catch (error) {
      console.log('No token found or invalid token during boot', error);
      await SecureStore.deleteItemAsync('access_token');
      await SecureStore.deleteItemAsync('refresh_token');
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (accessToken: string, refreshToken: string) => {
    // Save to SecureStore BEFORE calling /me so apiClient attaches it to the header!
    await SecureStore.setItemAsync('access_token', accessToken);
    await SecureStore.setItemAsync('refresh_token', refreshToken);
    try {
      const user = await authApi.me();
      setUserRole(user.role || 'user');
      setUserName(user.name || null);
    } catch(e) {
      setUserRole('user');
    }
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('refresh_token');
    setUserRole(null);
    setUserName(null);
  };

  return (
    <AuthContext.Provider value={{ isLoading, userRole, userName, isAuthenticated: !!userRole, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
