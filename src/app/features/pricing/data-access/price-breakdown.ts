import { type SeatCategory } from '../../venues/data-access/venue.models';
import {
  type PriceAdjustment,
  type PriceQuote,
  type PricingStrategyConfig,
} from './pricing.models';

/** Basis points → whole percent: 1500 → 15. */
export const percentFromBps = (basisPoints: number): number => basisPoints / 100;

/** Share (0..1) → whole percent: 0.75 → 75. */
export const percentFromShare = (share: number): number => Math.round(share * 100);

/** A translation key and its parameters. */
export interface Phrase {
  key: string;
  params: Record<string, number>;
}

/**
 * One sentence that explains the event's pricing rule to a buyer, or null
 * for fixed prices (nothing to explain).
 */
export function strategyPhrase(strategy: PricingStrategyConfig): Phrase | null {
  switch (strategy.type) {
    case 'FIXED':
      return null;
    case 'DEMAND': {
      const first = strategy.steps[0];
      const top = Math.max(...strategy.steps.map((step) => step.adjustmentBps));
      return {
        key: 'pricing.strategy.DEMAND',
        params: {
          from: percentFromShare(first?.occupancy ?? 0),
          max: percentFromBps(top),
        },
      };
    }
    case 'EARLY_BIRD':
      return {
        key: 'pricing.strategy.EARLY_BIRD',
        params: { discount: percentFromBps(strategy.discountBps), days: strategy.daysBefore },
      };
    case 'LAST_MINUTE':
      return {
        key: 'pricing.strategy.LAST_MINUTE',
        params: {
          discount: percentFromBps(strategy.discountBps),
          hours: strategy.hoursBefore,
          occupancy: percentFromShare(strategy.maxOccupancy),
        },
      };
  }
}

/** The current price of a seat category: from a live quote when there is one. */
export interface CurrentPrice {
  basePrice: number;
  price: number;
  adjustments: PriceAdjustment[];
}

export function currentPrice(
  quote: PriceQuote | null,
  tiers: Partial<Record<SeatCategory, number>> & { STANDARD: number },
  category: SeatCategory,
): CurrentPrice {
  const tier =
    quote?.tiers.find((t) => t.category === category) ??
    quote?.tiers.find((t) => t.category === 'STANDARD');
  if (tier) return { basePrice: tier.basePrice, price: tier.price, adjustments: tier.adjustments };
  const base = tiers[category] ?? tiers.STANDARD;
  return { basePrice: base, price: base, adjustments: [] };
}

/** Whether the price shown differs from the organizer's base price. */
export const isAdjusted = (price: CurrentPrice): boolean => price.price !== price.basePrice;
