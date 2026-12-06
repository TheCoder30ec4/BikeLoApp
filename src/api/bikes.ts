import { api, appendFile } from './client';
import { BIKE_UPDATE_KEYS, type Bike, type BikeCreateInput, type BikeUpdateBody, type UploadFile } from './types';

const enc = encodeURIComponent;

export const listBikes = () => api.get<Bike[]>('/bikes/', { auth: false });
export const getBike = (id: string) => api.get<Bike>(`/bikes/${enc(id)}`, { auth: false });

export const createBike = (i: BikeCreateInput) =>
  api.postForm<Bike>('/bikes/', () => {
    const fd = new FormData();
    fd.append('make', i.make);
    fd.append('model_name', i.model_name);
    if (i.description !== undefined) fd.append('description', i.description);
    fd.append('year', String(i.year));
    fd.append('km_driven', String(i.km_driven));
    fd.append('ownership', String(i.ownership));
    fd.append('price', String(i.price));
    fd.append('insurance', i.insurance ? 'true' : 'false');
    fd.append('is_new', i.is_new ? 'true' : 'false');
    fd.append('ads', i.ads ? 'true' : 'false');
    i.images.forEach((f, n) => appendFile(fd, `image_${n + 1}`, f));
    return fd;
  });

export const updateBike = (id: string, b: BikeUpdateBody) => {
  const body: Record<string, unknown> = {};
  for (const k of BIKE_UPDATE_KEYS) if (b[k] !== undefined) body[k] = b[k];
  return api.put<Bike>(`/bikes/${enc(id)}`, body);
};

export const deleteBike = (id: string) => api.delete<void>(`/bikes/${enc(id)}`);

export const addBikeImages = (id: string, files: UploadFile[]) =>
  api.postForm<Bike>(`/bikes/${enc(id)}/images`, () => {
    const fd = new FormData();
    files.forEach((f, n) => appendFile(fd, `image_${n + 1}`, f));
    return fd;
  });

export const deleteBikeImage = (id: string, imageId: number) =>
  api.delete<Bike>(`/bikes/${enc(id)}/images/${enc(String(imageId))}`);
