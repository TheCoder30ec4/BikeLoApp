import { api, appendFile } from './client';
import type { PartInput, PartUpdateInput, SparePart } from './types';

const enc = encodeURIComponent;

export const listParts = () => api.get<SparePart[]>('/spare-parts/', { auth: false });
export const getPart = (id: string) => api.get<SparePart>(`/spare-parts/${enc(id)}`, { auth: false });

function partForm(i: PartUpdateInput): () => FormData {
  return () => {
    const fd = new FormData();
    if (i.name !== undefined) fd.append('name', i.name);
    if (i.brand !== undefined) fd.append('brand', i.brand);
    if (i.compatible_models !== undefined) fd.append('compatible_models', i.compatible_models);
    if (i.price !== undefined) fd.append('price', String(i.price));
    if (i.condition !== undefined) fd.append('condition', i.condition);
    if (i.description !== undefined) fd.append('description', i.description);
    if (i.is_available !== undefined) fd.append('is_available', i.is_available ? 'true' : 'false');
    i.images?.forEach((f, n) => appendFile(fd, `image_${n + 1}`, f));
    return fd;
  };
}

export const createPart = (i: PartInput) => api.postForm<SparePart>('/spare-parts/', partForm(i));
export const updatePart = (id: string, i: PartUpdateInput) =>
  api.putForm<SparePart>(`/spare-parts/${enc(id)}`, partForm(i));
export const deletePart = (id: string) => api.delete<void>(`/spare-parts/${enc(id)}`);
