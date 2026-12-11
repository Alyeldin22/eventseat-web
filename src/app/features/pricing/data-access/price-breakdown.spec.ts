import { priceQuote } from '../../../../testing/pricing-fixtures';
import {
  currentPrice,
  isAdjusted,
  percentFromBps,
  percentFromShare,
  strategyPhrase,
} from './price-breakdown';
import { DEFAULT_STRATEGIES } from './pricing.models';

describe('price breakdown', () => {
  it('converts basis points and shares to percentages', () => {
    expect(percentFromBps(1_500)).toBe(15);
    expect(percentFromBps(-250)).toBe(-2.5);
    expect(percentFromShare(0.755)).toBe(76);
  });

  it('explains each strategy in one translatable sentence', () => {
    expect(strategyPhrase(DEFAULT_STRATEGIES.FIXED)).toBeNull();
    expect(strategyPhrase(DEFAULT_STRATEGIES.DEMAND)).toEqual({
      key: 'pricing.strategy.DEMAND',
      params: { from: 50, max: 35 },
    });
    expect(strategyPhrase(DEFAULT_STRATEGIES.EARLY_BIRD)).toEqual({
      key: 'pricing.strategy.EARLY_BIRD',
      params: { discount: 20, days: 30 },
    });
    expect(strategyPhrase(DEFAULT_STRATEGIES.LAST_MINUTE)).toEqual({
      key: 'pricing.strategy.LAST_MINUTE',
      params: { discount: 25, hours: 48, occupancy: 80 },
    });
  });

  it('takes the current price from the live quote, falling back to STANDARD', () => {
    const tiers = { STANDARD: 50_000, VIP: 150_000 };
    const quote = priceQuote();
    expect(currentPrice(quote, tiers, 'VIP')).toEqual({
      basePrice: 150_000,
      price: 165_000,
      adjustments: [{ code: 'DEMAND', basisPoints: 1_000 }],
    });
    expect(currentPrice(quote, tiers, 'ACCESSIBLE').price).toBe(55_000);
  });

  it('falls back to base prices without a quote', () => {
    const price = currentPrice(null, { STANDARD: 50_000, VIP: 150_000 }, 'PREMIUM');
    expect(price).toEqual({ basePrice: 50_000, price: 50_000, adjustments: [] });
    expect(isAdjusted(price)).toBeFalse();
    expect(isAdjusted({ ...price, price: 40_000 })).toBeTrue();
  });
});
