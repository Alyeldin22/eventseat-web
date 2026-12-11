import { type Currency } from '../../events/data-access/event.models';
import { type SeatCategory } from '../../venues/data-access/venue.models';

/** Mirrors eventseat-api/src/modules/pricing/pricing.types.ts. */
export const PRICING_STRATEGY_TYPES = ['FIXED', 'DEMAND', 'EARLY_BIRD', 'LAST_MINUTE'] as const;
export type PricingStrategyType = (typeof PRICING_STRATEGY_TYPES)[number];

export interface DemandStep {
  /** Share of seats taken, 0..1. */
  occupancy: number;
  /** Basis points: 1500 = +15 %. */
  adjustmentBps: number;
}

export type PricingStrategyConfig =
  | { type: 'FIXED' }
  | { type: 'DEMAND'; steps: DemandStep[] }
  | { type: 'EARLY_BIRD'; daysBefore: number; discountBps: number }
  | { type: 'LAST_MINUTE'; hoursBefore: number; discountBps: number; maxOccupancy: number };

export type AdjustmentCode = Exclude<PricingStrategyType, 'FIXED'>;

export interface PriceAdjustment {
  code: AdjustmentCode;
  /** Positive raises the price, negative lowers it. */
  basisPoints: number;
}

export interface TierQuote {
  category: SeatCategory;
  basePrice: number;
  price: number;
  adjustments: PriceAdjustment[];
}

/** `GET /events/:id/pricing`. */
export interface PriceQuote {
  eventId: string;
  currency: Currency;
  strategy: PricingStrategyConfig;
  /** 0..1 */
  occupancy: number;
  quotedAt: string;
  tiers: TierQuote[];
}

/** The API's defaults, used to prefill the organizer form. */
export const DEFAULT_STRATEGIES: {
  readonly [K in PricingStrategyType]: Extract<PricingStrategyConfig, { type: K }>;
} = {
  FIXED: { type: 'FIXED' },
  DEMAND: {
    type: 'DEMAND',
    steps: [
      { occupancy: 0.5, adjustmentBps: 1_000 },
      { occupancy: 0.75, adjustmentBps: 2_000 },
      { occupancy: 0.9, adjustmentBps: 3_500 },
    ],
  },
  EARLY_BIRD: { type: 'EARLY_BIRD', daysBefore: 30, discountBps: 2_000 },
  LAST_MINUTE: { type: 'LAST_MINUTE', hoursBefore: 48, discountBps: 2_500, maxOccupancy: 0.8 },
};
