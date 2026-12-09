import { MoneyPipe } from '../pipes/money.pipe';
import { formatMoney, toMajorUnits, toMinorUnits } from './money';

describe('money formatting', () => {
  it('formats whole amounts without decimals and others with two', () => {
    expect(formatMoney(50_000, 'EGP', 'en')).toContain('500');
    expect(formatMoney(50_000, 'EGP', 'en')).not.toContain('.00');
    expect(formatMoney(49_950, 'USD', 'en')).toBe('$499.50');
  });

  it('uses Arabic digits for Arabic', () => {
    expect(formatMoney(50_000, 'EGP', 'ar')).toContain('٥٠٠');
  });

  it('converts between major and minor units without float drift', () => {
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
    expect(toMinorUnits(19.99)).toBe(1_999);
    expect(toMajorUnits(1_999)).toBe(19.99);
  });

  it('the pipe renders nothing for missing amounts', () => {
    const pipe = new MoneyPipe();
    expect(pipe.transform(null, 'EGP', 'en')).toBe('');
    expect(pipe.transform(1_000, 'USD', 'en')).toBe('$10');
  });
});
