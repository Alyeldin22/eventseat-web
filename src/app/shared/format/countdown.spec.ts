import { formatCountdown } from './countdown';

describe('formatCountdown', () => {
  it('formats minutes and seconds with leading zeros', () => {
    expect(formatCountdown(10 * 60_000, 'en')).toBe('10:00');
    expect(formatCountdown(65_000, 'en')).toBe('01:05');
    expect(formatCountdown(75 * 60_000, 'en')).toBe('75:00');
  });

  it('rounds seconds up and never goes negative', () => {
    expect(formatCountdown(59_001, 'en')).toBe('01:00');
    expect(formatCountdown(1, 'en')).toBe('00:01');
    expect(formatCountdown(0, 'en')).toBe('00:00');
    expect(formatCountdown(-5_000, 'en')).toBe('00:00');
  });

  it('uses Arabic-Indic digits in Arabic', () => {
    expect(formatCountdown(9 * 60_000 + 5_000, 'ar')).toBe('٠٩:٠٥');
  });
});
