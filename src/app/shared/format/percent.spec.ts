import { formatBasisPoints, formatShare } from './percent';

describe('percent formatting', () => {
  it('formats shares as whole percentages', () => {
    expect(formatShare(0.62, 'en')).toBe('62%');
    expect(formatShare(1, 'en')).toBe('100%');
    expect(formatShare(0.62, 'ar')).toContain('٦٢');
  });

  it('formats basis points with their sign', () => {
    expect(formatBasisPoints(1_500, 'en')).toBe('+15%');
    expect(formatBasisPoints(-2_000, 'en')).toBe('-20%');
    expect(formatBasisPoints(1_250, 'en')).toBe('+12.5%');
    expect(formatBasisPoints(0, 'en')).toBe('0%');
    expect(formatBasisPoints(-2_000, 'ar')).toContain('٢٠');
  });
});
