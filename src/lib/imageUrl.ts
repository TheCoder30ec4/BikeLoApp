import { API_BASE } from '@/src/config';

export function imageUrl(u: string): string {
  return /^https?:\/\//.test(u) ? u : API_BASE + (u.startsWith('/') ? u : '/' + u);
}

export function firstImageUrl(images: { url: string }[] | undefined): string | null {
  const first = images?.[0];
  return first ? imageUrl(first.url) : null;
}
