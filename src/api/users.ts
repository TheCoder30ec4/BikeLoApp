import { api } from './client';
import type { AdminUserCreateBody, AdminUserUpdateBody, Message, User } from './types';

export const listUsers = () => api.get<User[]>('/users');
export const createUser = (b: AdminUserCreateBody) => api.post<User>('/users', b);
export const updateUser = (id: number, b: AdminUserUpdateBody) => {
  const body: AdminUserUpdateBody = {};
  if (b.name !== undefined) body.name = b.name;
  if (b.phone !== undefined) body.phone = b.phone;
  if (b.role !== undefined) body.role = b.role;
  if (b.status !== undefined) body.status = b.status;
  return api.patch<User>(`/users/${encodeURIComponent(String(id))}`, body);
};
export const deleteUser = (id: number) => api.delete<Message>(`/users/${encodeURIComponent(String(id))}`);
