import { MAX_DOCUMENT_BYTES } from '@/src/api/types';
import type { UploadFile } from '@/src/api/types';

export const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/** Parses a whole-number string within [min, max]; returns null when invalid. */
export function parseIntIn(s: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
  const t = s.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min && n <= max ? n : null;
}

export function parseNonNegNumber(s: string): number | null {
  const t = s.trim();
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

export const requiredText = (s: string, max: number): boolean => s.trim().length >= 1 && s.trim().length <= max;

const MIME_BY_EXT: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

export interface PickedAsset {
  uri: string;
  name?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  size?: number | null;
  fileSize?: number | null;
}

/** Turns a picker asset into an UploadFile, or returns an error message (type or size). */
export function toUploadFile(a: PickedAsset): { file: UploadFile } | { error: string } {
  const name = a.name ?? a.fileName ?? a.uri.split('/').pop() ?? 'upload';
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const type = a.mimeType && ALLOWED_DOC_TYPES.includes(a.mimeType) ? a.mimeType : a.mimeType ? '' : MIME_BY_EXT[ext] ?? '';
  if (!type) return { error: 'Only PDF, JPG or PNG files are allowed' };
  const size = a.size ?? a.fileSize;
  if (typeof size === 'number' && size > MAX_DOCUMENT_BYTES) return { error: 'File too large (max 10 MB)' };
  return { file: { uri: a.uri, name, type } };
}
