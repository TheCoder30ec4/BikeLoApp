import { api } from './client';
import type {
  LoginBody,
  Message,
  ResetPasswordBody,
  SignupBody,
  SignupResponse,
  TokenResponse,
} from './types';

export const signup = (b: SignupBody) =>
  api.post<SignupResponse>('/auth/signup', { name: b.name, email: b.email, password: b.password, phone: b.phone }, { auth: false });
export const login = (b: LoginBody) =>
  api.post<TokenResponse>('/auth/login', { email: b.email, password: b.password }, { auth: false });
export const verifyOtp = (email: string, code: string) =>
  api.post<Message>('/auth/verify-otp', { email, 'verify-otp': code }, { auth: false });
export const resendOtp = (email: string) => api.post<Message>('/auth/resend-otp', { email }, { auth: false });
export const forgotPassword = (email: string) =>
  api.post<Message>('/auth/forgot-password', { email }, { auth: false });
export const resetPassword = (b: ResetPasswordBody) =>
  api.post<Message>(
    '/auth/reset-password',
    { email: b.email, 'verify-otp': b['verify-otp'], new_password: b.new_password },
    { auth: false },
  );
export const logout = (refreshToken: string) =>
  api.post<void>('/auth/logout', { refresh_token: refreshToken }, { auth: false });
