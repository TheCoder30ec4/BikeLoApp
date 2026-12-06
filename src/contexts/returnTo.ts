export const DEFAULT_RETURN_TO = '/(tabs)/home';

/** Accepts only an in-app absolute path; anything else falls back to home. */
export function safeReturnTo(p: unknown): string {
  if (typeof p !== 'string' || p.length > 512) return DEFAULT_RETURN_TO;
  if (!p.startsWith('/') || p.startsWith('//') || p.includes('\\')) return DEFAULT_RETURN_TO;
  if (/^[a-z][a-z0-9+.-]*:/i.test(p)) return DEFAULT_RETURN_TO;
  return p;
}

/** Query suffix for passing a sanitised returnTo along; empty when it is the default. */
export function returnToQuery(p: unknown, sep: '?' | '&'): string {
  const r = safeReturnTo(p);
  return r === DEFAULT_RETURN_TO ? '' : `${sep}returnTo=${encodeURIComponent(r)}`;
}
