import {
  type BestSeatsResult,
  type SeatSuggestion,
} from '../app/features/bookings/data-access/booking.models';
import { type PriceQuote } from '../app/features/pricing/data-access/pricing.models';
import { type WaitlistEntry } from '../app/features/waitlist/data-access/waitlist.models';

/** Demand pricing at 60 % occupancy: +10 % on every tier of the fixture event. */
export function priceQuote(overrides: Partial<PriceQuote> = {}): PriceQuote {
  const adjustments = [{ code: 'DEMAND' as const, basisPoints: 1_000 }];
  return {
    eventId: 'e1',
    currency: 'EGP',
    strategy: { type: 'DEMAND', steps: [{ occupancy: 0.5, adjustmentBps: 1_000 }] },
    occupancy: 0.6,
    quotedAt: '2026-12-09T10:00:00.000Z',
    tiers: [
      { category: 'STANDARD', basePrice: 50_000, price: 55_000, adjustments },
      { category: 'VIP', basePrice: 150_000, price: 165_000, adjustments },
    ],
    ...overrides,
  };
}

export function suggestion(
  seatIds: string[],
  overrides: Partial<SeatSuggestion> = {},
): SeatSuggestion {
  return {
    seats: seatIds.map((seatId) => {
      const [section, row, number] = seatId.split('-');
      return {
        seatId,
        sectionCode: section!,
        sectionName: 'Orchestra',
        sectionKind: 'ORCHESTRA',
        sectionIndex: 1,
        row: row!,
        number: Number(number),
        category: 'STANDARD',
        basePrice: 50_000,
        price: 55_000,
      };
    }),
    total: 55_000 * seatIds.length,
    score: 0.9,
    breakdown: { centrality: 1, front: 1, price: 0.6, orphans: 0 },
    ...overrides,
  };
}

export function bestSeatsResult(overrides: Partial<BestSeatsResult> = {}): BestSeatsResult {
  return {
    eventId: 'e1',
    quantity: 2,
    currency: 'EGP',
    suggestions: [
      suggestion(['ORC-A-1', 'ORC-A-2']),
      suggestion(['ORC-B-1', 'ORC-B-2'], { score: 0.7 }),
    ],
    quotedAt: '2026-12-09T10:00:00.000Z',
    ...overrides,
  };
}

export function waitlistEntry(overrides: Partial<WaitlistEntry> = {}): WaitlistEntry {
  return {
    id: 'w1',
    eventId: 'e1',
    userId: 'u1',
    quantity: 2,
    accessible: false,
    status: 'WAITING',
    position: 3,
    joinedAt: '2026-12-09T10:00:00.000Z',
    offeredAt: null,
    offerExpiresAt: null,
    ...overrides,
  };
}
