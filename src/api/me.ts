import { api } from './client';
import type { Me, Message, UpdateMeBody } from './types';

export const getMe = () => api.get<Me>('/users/me');
export const updateMe = (b: UpdateMeBody) => {
  const body: UpdateMeBody = {};
  if (b.name !== undefined) body.name = b.name;
  if (b.phone !== undefined) body.phone = b.phone;
  return api.patch<Me>('/users/me', body);
};
export const deleteMe = () => api.delete<Message>('/users/me');
