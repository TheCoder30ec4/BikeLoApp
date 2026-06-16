import { apiClient } from './client';

export const authApi = {
  login: async (data: any) => {
    const res = await apiClient('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res; // so react query captures the error
    return await res.json();
  },
  
  signup: async (data: any) => {
    const res = await apiClient('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    return await res.json();
  },

  verifyOtp: async (data: any) => {
    const res = await apiClient('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    return await res.json();
  },

  forgotPassword: async (data: any) => {
    const res = await apiClient('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    return await res.json();
  },

  resetPassword: async (data: any) => {
    const res = await apiClient('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) throw res;
    return await res.json();
  },

  me: async () => {
    const res = await apiClient('/auth/me', {
      method: 'GET',
    });
    if (!res.ok) throw res;
    return await res.json();
  }
};
