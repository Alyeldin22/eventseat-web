import { type AppNotification, type NotificationType, viewOf } from './notification.models';

const n = (type: NotificationType, data: AppNotification['data']): AppNotification => ({
  id: 'n1',
  type,
  data,
  readAt: null,
  createdAt: '2026-12-12T18:00:00.000Z',
});

describe('viewOf', () => {
  it('links booking notifications to the booking', () => {
    expect(
      viewOf(
        n('BOOKING_CONFIRMED', { bookingId: 'b1', eventTitle: 'Gig', seats: 2, eventId: 'e1' }),
      ),
    ).toEqual({
      key: 'notifications.types.BOOKING_CONFIRMED',
      params: { eventTitle: 'Gig', seats: 2 },
      link: ['/bookings', 'b1'],
    });
    expect(viewOf(n('BOOKING_CANCELLED', { bookingId: 'b1' })).link).toEqual(['/bookings', 'b1']);
  });

  it('sends expired holds and waitlist offers back to seat selection', () => {
    expect(viewOf(n('HOLD_EXPIRED', { eventId: 'e1', eventTitle: 'Gig' })).link).toEqual([
      '/events',
      'e1',
      'book',
    ]);
    expect(
      viewOf(
        n('WAITLIST_OFFER', {
          eventId: 'e1',
          eventTitle: 'Gig',
          quantity: 3,
          offerExpiresAt: '2026-12-12T18:30:00.000Z',
        }),
      ),
    ).toEqual({
      key: 'notifications.types.WAITLIST_OFFER',
      params: { eventTitle: 'Gig', quantity: 3, offerExpiresAt: '2026-12-12T18:30:00.000Z' },
      link: ['/events', 'e1', 'book'],
    });
  });

  it('links a check-in to the ticket', () => {
    expect(
      viewOf(n('TICKET_CHECKED_IN', { ticketId: 't1', eventTitle: 'Gig', row: 'C', number: 7 })),
    ).toEqual({
      key: 'notifications.types.TICKET_CHECKED_IN',
      params: { eventTitle: 'Gig', row: 'C', number: 7 },
      link: ['/tickets', 't1'],
    });
  });

  it('tolerates missing parameters and unknown types', () => {
    expect(viewOf(n('BOOKING_CONFIRMED', {}))).toEqual({
      key: 'notifications.types.BOOKING_CONFIRMED',
      params: { eventTitle: '', seats: 0 },
      link: null,
    });
    expect(viewOf(n('SOMETHING_NEW' as NotificationType, {}))).toEqual({
      key: 'notifications.types.UNKNOWN',
      params: {},
      link: null,
    });
  });
});
