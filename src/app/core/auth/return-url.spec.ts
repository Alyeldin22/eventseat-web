import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps in-app paths with query strings', () => {
    expect(safeReturnUrl('/account')).toBe('/account');
    expect(safeReturnUrl('/events?page=2')).toBe('/events?page=2');
  });

  it('falls back for anything that could leave the app', () => {
    for (const url of ['https://evil.com', '//evil.com', '/\\evil.com', 'account', '', null, 42]) {
      expect(safeReturnUrl(url)).toBe('/');
    }
  });

  it('uses the given fallback', () => {
    expect(safeReturnUrl(undefined, '/account')).toBe('/account');
  });
});
