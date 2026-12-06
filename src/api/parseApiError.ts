import { ApiError } from './client';

export const RATE_LIMIT_MESSAGE = 'Too many requests. Please wait a minute and try again.';

/**
 * 413 is context-aware: images are max 5 MB, documents max 10 MB. Pass `maxMb` to name the limit;
 * without it the text is plain "File too large".
 * 429 wins over a string detail: the server detail there is generic, the wait time is what users need.
 */
export function parseApiError(e: unknown, ctx?: { maxMb?: number }): string {
  if (!(e instanceof ApiError)) return 'Something went wrong';
  const s = e.status;
  if (s === 429) {
    return e.retryAfter
      ? `Too many requests. Please wait ${e.retryAfter} seconds and try again.`
      : RATE_LIMIT_MESSAGE;
  }
  if (e.detail) return e.detail;
  if (s === 0) return e.message || 'Network error, check your connection';
  if (s === 401) return 'Please log in again';
  if (s === 403) return 'You do not have permission to do that';
  if (s === 404) return 'Not found';
  if (s === 413) return ctx?.maxMb ? `File too large (max ${ctx.maxMb} MB)` : 'File too large';
  if (s === 415) return 'Unsupported file type';
  if (s >= 500) return 'Server error, try again';
  return 'Something went wrong';
}
