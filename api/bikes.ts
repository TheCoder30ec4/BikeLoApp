import api, { API_URL } from './client';
import { Platform } from 'react-native';

export const resolveImageUrl = (img: any): string | null => {
  if (!img) return null;
  let uri: any = '';
  if (typeof img === 'string') {
    uri = img;
  } else if (typeof img === 'object') {
    uri = img.url || img.image_url || img.image || img.file || img.uri || img.path || '';
  }
  
  // If it's still an object (nested metadata), fetch its actual url string
  if (typeof uri === 'object' && uri !== null) {
      uri = uri.url || uri.image || '';
  }

  if (typeof uri === 'string' && uri) {
    if (uri.startsWith('http')) {
      return uri;
    }
    
    // Standardize leading slash
    const cleanUri = uri.startsWith('/') ? uri : `/${uri}`;
    
    // If it's a relative path without /media/ prefix, some backends need it.
    // However, we should trust the API's provided path if it starts with /
    return `${API_URL}${cleanUri}`;
  }
  
  return null;
};
export interface Bike {
  id: number;
  make: string;
  model_name: string;
  year: number;
  km_driven: number;
  ownership: number;
  price: number;
  insurance: boolean;
  is_new: boolean;
  description: string;
  is_ad: boolean;
  image_count: number;
  created_at: string;
  updated_at: string;
  images: { id: number; url: string }[];
}

export interface BikeCreate {
  make: string;
  model_name: string;
  year: number;
  km_driven: number;
  ownership: number;
  price: number;
  insurance: boolean;
  is_new: boolean;
  description: string;
  is_ad: boolean;
  images: string[]; // Still strings for creation input
}

export interface BikeUpdate {
  make: string;
  model_name: string;
  year: number;
  km_driven: number;
  ownership: number;
  price: number;
  insurance: boolean;
  is_new: boolean;
  description: string;
  is_ad: boolean;
}

export const bikesApi = {
  list: async (): Promise<Bike[]> => {
    const response = await api.get('/bikes/');
    return response.data;
  },

  get: async (id: number): Promise<Bike> => {
    const response = await api.get(`/bikes/${id}`);
    return response.data;
  },

  create: async (data: BikeCreate): Promise<Bike> => {
    const formData = new FormData();
    formData.append('make', data.make);
    formData.append('model_name', data.model_name);
    formData.append('year', data.year.toString());
    formData.append('km_driven', data.km_driven.toString());
    formData.append('ownership', data.ownership.toString());
    formData.append('price', data.price.toString());
    formData.append('insurance', data.insurance ? 'true' : 'false');
    formData.append('is_new', data.is_new ? 'true' : 'false');
    formData.append('description', data.description || '');
    // Backend uses 'ads' not 'is_ad' per OpenAPI schema
    formData.append('ads', data.is_ad ? 'true' : 'false');

    // Backend expects individual file fields: image_1, image_2, ... image_6
    if (data.images && data.images.length > 0) {
      data.images.forEach((uri, index) => {
        if (index < 6) {
          const fieldName = `image_${index + 1}`;
          formData.append(fieldName, {
            uri: uri,
            name: `bike_photo_${index + 1}.jpg`,
            type: 'image/jpeg',
          } as any);
        }
      });
    }

    const response = await api.postForm('/bikes/', formData);
    return response.data;
  },

  update: async (id: number, data: BikeUpdate): Promise<Bike> => {
    const response = await api.put(`/bikes/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/bikes/${id}`);
  },
};
