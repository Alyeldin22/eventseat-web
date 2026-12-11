import { type Booking } from '../app/features/bookings/data-access/booking.models';

/** A booking held at 10:00 server time for 10 minutes, for the event in event-fixtures. */
export function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    userId: 'u1',
    event: {
      id: 'e1',
      title: 'Cairo Jazz Night',
      startsAt: '2026-12-20T18:00:00.000Z',
      endsAt: '2026-12-20T21:00:00.000Z',
      venueName: 'Cairo Opera House',
      city: 'Cairo',
    },
    seats: [
      {
        seatId: 'ORC-A-2',
        sectionCode: 'ORC',
        sectionName: 'Orchestra',
        sectionKind: 'ORCHESTRA',
        sectionIndex: 1,
        row: 'A',
        number: 2,
        category: 'VIP',
        basePrice: 150_000,
        price: 150_000,
      },
      {
        seatId: 'ORC-B-2',
        sectionCode: 'ORC',
        sectionName: 'Orchestra',
        sectionKind: 'ORCHESTRA',
        sectionIndex: 1,
        row: 'B',
        number: 2,
        category: 'STANDARD',
        basePrice: 50_000,
        price: 50_000,
      },
    ],
    currency: 'EGP',
    total: 200_000,
    status: 'HELD',
    heldAt: '2026-12-09T10:00:00.000Z',
    expiresAt: '2026-12-09T10:10:00.000Z',
    confirmedAt: null,
    cancelledAt: null,
    expiredAt: null,
    actions: ['confirm', 'cancel'],
    createdAt: '2026-12-09T10:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
    ...overrides,
  };
}
