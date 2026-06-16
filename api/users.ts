import api from './client';

export interface UserDetails {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  is_verified: boolean;
}

export interface UserCreate {
  name: string;
  email: string;
  phone: string;
  password?: string;
  role?: string;
  status?: string;
}

export const usersApi = {
  me: async (): Promise<UserDetails> => {
    const { data } = await api.get('/users/me');
    return data;
  },

  list: async (): Promise<UserDetails[]> => {
    const { data } = await api.get('/users');
    return data;
  },

  create: async (data: UserCreate): Promise<UserDetails> => {
    const { data: result } = await api.post('/users', data);
    return result;
  },

  update: async (id: number, data: Partial<UserCreate>): Promise<UserDetails> => {
    const { data: result } = await api.put(`/users/${id}`, data);
    return result;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  },
};
