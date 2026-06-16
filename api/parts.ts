import api, { API_URL } from './client';
import { resolveImageUrl } from './bikes';

export interface SparePart {
  id: number;
  name: string;
  brand: string;
  compatible_models: string;
  price: number;
  condition: string;
  description: string;
  is_available: boolean;
  image_count: number;
  created_at: string;
  updated_at: string;
  images: { id: number; url: string }[];
}

export interface SparePartCreate {
  name: string;
  brand: string;
  compatible_models: string;
  price: number;
  condition: string;
  description: string;
  is_available: boolean;
  images?: string[];
}

export const partsApi = {
  list: async (): Promise<SparePart[]> => {
    const response = await api.get('/spare-parts/');
    return response.data;
  },

  get: async (id: number): Promise<SparePart> => {
    const response = await api.get(`/spare-parts/${id}`);
    return response.data;
  },

  create: async (data: SparePartCreate): Promise<SparePart> => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('brand', data.brand);
    formData.append('compatible_models', data.compatible_models);
    formData.append('price', data.price.toString());
    formData.append('condition', data.condition);
    formData.append('description', data.description || '');
    formData.append('is_available', data.is_available ? 'true' : 'false');

    if (data.images && data.images.length > 0) {
      data.images.forEach((uri, index) => {
        if (index < 5) {
          const fieldName = `image_${index + 1}`;
          formData.append(fieldName, {
            uri: uri,
            name: `part_photo_${index + 1}.jpg`,
            type: 'image/jpeg'
          } as any);
        }
      });
    }

    const response = await api.postForm('/spare-parts/', formData);
    return response.data;
  },

  update: async (id: number, data: Partial<SparePartCreate>): Promise<SparePart> => {
    const formData = new FormData();
    if (data.name) formData.append('name', data.name);
    if (data.brand) formData.append('brand', data.brand);
    if (data.compatible_models) formData.append('compatible_models', data.compatible_models);
    if (data.price !== undefined) formData.append('price', data.price.toString());
    if (data.condition) formData.append('condition', data.condition);
    if (data.description !== undefined) formData.append('description', data.description || '');
    if (data.is_available !== undefined) formData.append('is_available', data.is_available ? 'true' : 'false');

    if (data.images && data.images.length > 0) {
      data.images.forEach((uri, index) => {
        if (index < 5 && uri.startsWith('file')) {
          const fieldName = `image_${index + 1}`;
          formData.append(fieldName, {
            uri: uri,
            name: `part_photo_${index + 1}.jpg`,
            type: 'image/jpeg'
          } as any);
        }
      });
    }

    const response = await api.putForm(`/spare-parts/${id}`, formData);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/spare-parts/${id}`);
  },
};
