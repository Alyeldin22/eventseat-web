import { LocalizedDatePipe } from './localized-date.pipe';

describe('LocalizedDatePipe', () => {
  const pipe = new LocalizedDatePipe();
  const iso = '2026-12-08T10:00:00.000Z';

  it('formats in English', () => {
    expect(pipe.transform(iso, 'en', { dateStyle: 'long', timeZone: 'UTC' })).toBe(
      '8 December 2026',
    );
  });

  it('formats in Arabic with Arabic month names and digits', () => {
    const text = pipe.transform(iso, 'ar', { dateStyle: 'long', timeZone: 'UTC' });

    expect(text).toContain('ديسمبر');
    expect(text).toContain('٢٠٢٦');
  });

  it('returns an empty string for missing or invalid dates', () => {
    expect(pipe.transform(null, 'en')).toBe('');
    expect(pipe.transform('not a date', 'en')).toBe('');
  });
});
