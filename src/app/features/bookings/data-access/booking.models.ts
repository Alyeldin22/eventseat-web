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
  /** Minor units. */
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

/** A response together with the server's clock at the time it answered. */
export interface Timed<T> {
  value: T;
  serverTime: string | null;
}
