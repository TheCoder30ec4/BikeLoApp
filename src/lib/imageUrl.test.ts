/* eslint-disable @typescript-eslint/no-require-imports -- isolateModules needs require() after env is set */
const ORIGINAL_ENV = process.env.EXPO_PUBLIC_API_URL;

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = ORIGINAL_ENV;
});

describe('imageUrl', () => {
  it('prefixes relative paths with API_BASE', () => {
    const { imageUrl } = require('@/src/lib/imageUrl') as typeof import('@/src/lib/imageUrl');
    const cfg = require('@/src/config') as typeof import('@/src/config');
    expect(imageUrl('/static/bikes/1/a.jpg')).toBe(`${cfg.API_BASE}/static/bikes/1/a.jpg`);
    expect(imageUrl('static/a.jpg')).toBe(`${cfg.API_BASE}/static/a.jpg`);
  });

  it('returns absolute https urls unchanged', () => {
    const { imageUrl } = require('@/src/lib/imageUrl') as typeof import('@/src/lib/imageUrl');
    expect(imageUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
  });

  it('treats a non-scheme string starting with http as relative', () => {
    const { imageUrl } = require('@/src/lib/imageUrl') as typeof import('@/src/lib/imageUrl');
    const { API_BASE } = require('@/src/config') as typeof import('@/src/config');
    expect(imageUrl('httpfoo/x.jpg')).toBe(`${API_BASE}/httpfoo/x.jpg`);
  });

  it('strips the trailing slash from a configured base', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://x.test/';
    jest.isolateModules(() => {
      const { imageUrl } = require('@/src/lib/imageUrl') as typeof import('@/src/lib/imageUrl');
      expect(imageUrl('/static/a.jpg')).toBe('https://x.test/static/a.jpg');
    });
  });

  it('firstImageUrl returns null for empty input and the first url otherwise', () => {
    const { firstImageUrl, imageUrl } = require('@/src/lib/imageUrl') as typeof import('@/src/lib/imageUrl');
    expect(firstImageUrl(undefined)).toBeNull();
    expect(firstImageUrl([])).toBeNull();
    expect(firstImageUrl([{ url: '/a.jpg' }, { url: '/b.jpg' }])).toBe(imageUrl('/a.jpg'));
  });
});
