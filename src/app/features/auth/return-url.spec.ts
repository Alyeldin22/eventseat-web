import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps in-app paths', () => {
    expect(safeReturnUrl('/account?tab=tickets')).toBe('/account?tab=tickets');
  });

  for (const unsafe of [undefined, null, '', 'https://evil.example', '//evil.example', '/\\evil']) {
    it(`falls back to home for ${JSON.stringify(unsafe)}`, () => {
      expect(safeReturnUrl(unsafe)).toBe('/');
    });
  }

  it('does not loop back to the auth pages', () => {
    expect(safeReturnUrl('/auth/login')).toBe('/');
  });
});
