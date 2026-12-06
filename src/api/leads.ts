import { api } from './client';
import type { LeadBody, Message } from './types';

export const captureLead = (b: LeadBody) => {
  const body: Record<string, unknown> = { name: b.name, phone: b.phone };
  if (b.message !== undefined) body.message = b.message;
  if (b.bike_id !== undefined) body.bike_id = b.bike_id;
  else if (b.part_id !== undefined) body.part_id = b.part_id;
  return api.post<Message>('/leads/capture', body);
};
