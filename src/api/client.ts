import * as SecureStore from 'expo-secure-store';
import { API_BASE } from '@/src/config';
import type { Paged, UploadFile } from './types';

export class ApiError extends Error {
  status: number;
  detail: string;
  retryAfter?: number;
  raw?: unknown;
  constructor(status: number, detail: string, opts?: { retryAfter?: number; raw?: unknown }) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.retryAfter = opts?.retryAfter;
    this.raw = opts?.raw;
  }
}

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface RequestOptions {
  json?: unknown;
  form?: () => FormData;
  auth?: boolean;
  timeoutMs?: number;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
}

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const NO_REFRESH = /^\/auth\/(login|signup|refresh|logout|resend-otp|verify-otp|forgot-password|reset-password)(\/|\?|$)/;

let cache: Tokens | null = null;

export async function getTokens(): Promise<Tokens | null> {
  if (cache) return cache;
  try {
    const [a, r] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_KEY),
      SecureStore.getItemAsync(REFRESH_KEY),
    ]);
    if (a && r) cache = { access_token: a, refresh_token: r };
  } catch {
    // secure store unavailable: behave as signed out
  }
  return cache;
}

export async function setTokens(t: Tokens): Promise<void> {
  cache = t;
  try {
    await SecureStore.setItemAsync(ACCESS_KEY, t.access_token);
    await SecureStore.setItemAsync(REFRESH_KEY, t.refresh_token);
  } catch {
    // keep the in-memory copy for this session
  }
}

export async function clearTokens(): Promise<void> {
  cache = null;
  try {
    await SecureStore.deleteItemAsync(ACCESS_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  } catch {
    // nothing to clean up
  }
}

const listeners = new Set<() => void>();
export function onSessionExpired(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function appendFile(fd: FormData, field: string, f: UploadFile): void {
  // React Native accepts a {uri,name,type} object as a file part.
  fd.append(field, { uri: f.uri, name: f.name, type: f.type } as unknown as Blob);
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  let url = API_BASE + path;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  }
  return url;
}

function errorDetail(body: unknown): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const d = (body as { detail: unknown }).detail;
    if (typeof d === 'string') return d;
    if (Array.isArray(d)) {
      const first = d[0] as { msg?: unknown } | undefined;
      if (first && typeof first.msg === 'string') return first.msg;
    }
  }
  return '';
}

interface Raw<T> {
  data: T;
  headers: Headers;
}

async function exec<T>(
  method: Method,
  path: string,
  opts: RequestOptions,
  accessToken: string | null,
): Promise<Raw<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;
  if (opts.form) {
    body = opts.form();
  } else if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? 20000);
  const onExternalAbort = () => controller.abort();
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', onExternalAbort);
  }

  try {
    let res: Response;
    let text: string;
    try {
      res = await fetch(buildUrl(path, opts.query), { method, headers, body, signal: controller.signal });
      text = await res.text();
    } catch (e) {
      if (timedOut) throw new ApiError(0, 'Network timeout', { raw: e });
      const msg = e instanceof Error && e.message ? e.message : 'Network error';
      throw new ApiError(0, msg, { raw: e });
    }
    if (!res.ok) {
      let raw: unknown = text;
      try {
        raw = text ? JSON.parse(text) : undefined;
      } catch {
        // keep the text body
      }
      const ra = Number(res.headers.get('Retry-After'));
      throw new ApiError(res.status, errorDetail(raw), {
        retryAfter: Number.isFinite(ra) && ra > 0 ? ra : undefined,
        raw,
      });
    }
    if (res.status === 204 || text.trim() === '') return { data: undefined as T, headers: res.headers };
    try {
      return { data: JSON.parse(text) as T, headers: res.headers };
    } catch (e) {
      throw new ApiError(res.status, 'Invalid response from server', { raw: e });
    }
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onExternalAbort);
  }
}

let refreshPromise: Promise<void> | null = null;

/** Resolves when new tokens are stored. Throws ApiError on failure. */
function refreshOnce(refreshToken: string): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const { data } = await exec<Tokens & { token_type?: string }>(
          'POST',
          '/auth/refresh',
          { json: { refresh_token: refreshToken }, auth: false },
          null,
        );
        await setTokens({ access_token: data.access_token, refresh_token: data.refresh_token });
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          await clearTokens();
          listeners.forEach((cb) => cb());
        }
        throw e;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function run<T>(method: Method, path: string, opts: RequestOptions): Promise<Raw<T>> {
  const useAuth = opts.auth !== false;
  const tokens = useAuth ? await getTokens() : null;
  const sent = tokens?.access_token ?? null;
  try {
    return await exec<T>(method, path, opts, sent);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    if (!useAuth || NO_REFRESH.test(path) || !tokens?.refresh_token) throw e;
    const current = await getTokens();
    if (current && current.access_token !== sent) {
      // another request already rotated the tokens
      return exec<T>(method, path, opts, current.access_token);
    }
    try {
      await refreshOnce(tokens.refresh_token);
    } catch (re) {
      if (re instanceof ApiError && (re.status === 401 || re.status === 403)) throw e;
      throw re;
    }
    const fresh = await getTokens();
    return exec<T>(method, path, opts, fresh?.access_token ?? null);
  }
}

export async function request<T>(method: Method, path: string, opts: RequestOptions = {}): Promise<T> {
  return (await run<T>(method, path, opts)).data;
}

export async function requestWithTotal<T>(path: string, opts: RequestOptions = {}): Promise<Paged<T>> {
  const { data, headers } = await run<T[]>('GET', path, opts);
  const items = data ?? [];
  const total = Number(headers.get('X-Total-Count'));
  return { items, total: headers.get('X-Total-Count') !== null && Number.isFinite(total) ? total : items.length };
}

export const api = {
  get: <T>(path: string, opts?: Omit<RequestOptions, 'json' | 'form'>) => request<T>('GET', path, opts),
  post: <T>(path: string, json?: unknown, opts?: RequestOptions) => request<T>('POST', path, { ...opts, json }),
  put: <T>(path: string, json?: unknown, opts?: RequestOptions) => request<T>('PUT', path, { ...opts, json }),
  patch: <T>(path: string, json?: unknown, opts?: RequestOptions) => request<T>('PATCH', path, { ...opts, json }),
  delete: <T = void>(path: string, opts?: RequestOptions) => request<T>('DELETE', path, opts),
  postForm: <T>(path: string, form: () => FormData, opts?: RequestOptions) =>
    request<T>('POST', path, { ...opts, form }),
  putForm: <T>(path: string, form: () => FormData, opts?: RequestOptions) =>
    request<T>('PUT', path, { ...opts, form }),
};
