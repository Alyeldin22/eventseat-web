import { type Currency } from '../../events/data-access/event.models';
import { type SeatCategory, type SectionKind } from '../../venues/data-access/venue.models';

/** Mirrors eventseat-api/src/modules/bookings/booking.types.ts. */
export const BOOKING_STATUSES = ['HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Mirrors the API's default `HOLD_MAX_SEATS`; the API has the final word. */
export const MAX_SEATS_PER_BOOKING = 10;

/** Actions the API says the caller may take next. */
export type BookingAction = 'confirm' | 'cancel';

export interface BookedSeat {
  seatId: string;
  sectionCode: string;
  sectionName: string;
  sectionKind: SectionKind;
  sectionIndex: number;
  row: string;
  number: number;
  category: SeatCategory;
  /** The organizer's tier price when the seat was held, minor units. */
  basePrice: number;
  /** What the buyer pays after dynamic pricing, minor units. */
  price: number;
}

export interface Booking {
  id: string;
  userId: string;
  event: {
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    venueName: string;
    city: string;
  };
  seats: BookedSeat[];
  currency: Currency;
  total: number;
  status: BookingStatus;
  heldAt: string;
  expiresAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  actions: BookingAction[];
  createdAt: string;
  updatedAt: string;
}

/** Seats that are not free for one event (`GET /events/:id/seats`). */
export interface SeatAvailability {
  eventId: string;
  held: string[];
  sold: string[];
  /** Held by the signed-in user. */
  mine: string[];
}

export interface HoldSeatsRequest {
  eventId: string;
  seatIds: string[];
}

/** `GET /events/:id/best-seats` query. */
export interface BestSeatsQuery {
  quantity: number;
  categories?: SeatCategory[];
  maxPrice?: number;
  limit?: number;
}

export interface SeatScore {
  /** 0..1, 1 = middle of the row. */
  centrality: number;
  /** 0..1, 1 = best row. */
  front: number;
  /** 0..1, 1 = cheapest on sale. */
  price: number;
  /** Single seats the block would leave stranded. */
  orphans: number;
}

export interface SeatSuggestion {
  seats: BookedSeat[];
  total: number;
  score: number;
  breakdown: SeatScore;
}

export interface BestSeatsResult {
  eventId: string;
  quantity: number;
  currency: Currency;
  suggestions: SeatSuggestion[];
  quotedAt: string;
}

/** A response together with the server's clock at the time it answered. */
export interface Timed<T> {
  value: T;
  serverTime: string | null;
}
