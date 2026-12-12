import { type Ticket, type TicketWithQr } from '../app/features/tickets/data-access/ticket.models';

/** A ticket as the API would send it. */
export function ticket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: 't1',
    bookingId: 'b1',
    event: {
      id: 'e1',
      title: 'Cairo Jazz Night',
      startsAt: '2026-12-20T19:00:00.000Z',
      endsAt: '2026-12-20T22:00:00.000Z',
      venueName: 'Cairo Opera House',
      city: 'Cairo',
    },
    seat: {
      seatId: 'ORC-A-1',
      sectionCode: 'ORC',
      sectionName: 'Orchestra',
      sectionKind: 'ORCHESTRA',
      sectionIndex: 1,
      row: 'A',
      number: 1,
      category: 'VIP',
    },
    shortCode: 'ABCDE-12345',
    status: 'VALID',
    issuedAt: '2026-12-09T10:00:00.000Z',
    checkedInAt: null,
    voidedAt: null,
    ...overrides,
  };
}

export function ticketWithQr(overrides: Partial<TicketWithQr> = {}): TicketWithQr {
  return {
    ...ticket(),
    qrPayload: 'ES1.t1.signature',
    qrDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    ...overrides,
  };
}
