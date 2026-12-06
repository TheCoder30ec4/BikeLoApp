import { safeReturnTo } from './returnTo';

describe('safeReturnTo', () => {
  it('keeps in-app paths', () => {
    expect(safeReturnTo('/bike/abc')).toBe('/bike/abc');
    expect(safeReturnTo('/(tabs)/profile')).toBe('/(tabs)/profile');
  });
  it.each(['https://evil.com', '//evil.com', 'javascript:alert(1)', '/\\evil', 'evil', '', undefined, 5, `/${'a'.repeat(600)}`])(
    'falls back for %p',
    (v) => expect(safeReturnTo(v)).toBe('/(tabs)/home'),
  );
});
