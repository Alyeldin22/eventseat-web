import { type SeatCategory, type SectionKind } from '../../venues/data-access/venue.models';

/** Mirrors eventseat-api/src/modules/tickets/ticket.types.ts. */
export const TICKET_STATUSES = ['VALID', 'CHECKED_IN', 'VOID'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface TicketSeat {
  seatId: string;
  sectionCode: string;
  sectionName: string;
  sectionKind: SectionKind;
  sectionIndex: number;
  row: string;
  number: number;
  category: SeatCategory;
}

export interface Ticket {
  id: string;
  bookingId: string;
  event: {
    id: string;
    title: string;
    startsAt: string;
    endsAt: string;
    venueName: string;
    city: string;
  };
  seat: TicketSeat;
  /** `XXXXX-XXXXX`, for typing at the door. */
  shortCode: string;
  status: TicketStatus;
  issuedAt: string;
  checkedInAt: string | null;
  voidedAt: string | null;
}

/** One ticket as its holder sees it, with the QR code to show at the door. */
export interface TicketWithQr extends Ticket {
  qrPayload: string;
  /** `data:image/png;base64,...` */
  qrDataUrl: string;
}

export interface TicketQuery {
  page?: number;
  limit?: number;
  status?: TicketStatus | null;
  eventId?: string | null;
}

/** Tickets of one event, in the order the list shows them. */
export interface TicketGroup {
  eventId: string;
  title: string;
  startsAt: string;
  venueName: string;
  city: string;
  tickets: Ticket[];
}

/**
 * Groups a page of tickets by event, keeping the API's order (soonest event
 * first). One pass, O(n).
 */
export function groupByEvent(tickets: readonly Ticket[]): TicketGroup[] {
  const groups = new Map<string, TicketGroup>();
  for (const ticket of tickets) {
    let group = groups.get(ticket.event.id);
    if (!group) {
      group = {
        eventId: ticket.event.id,
        title: ticket.event.title,
        startsAt: ticket.event.startsAt,
        venueName: ticket.event.venueName,
        city: ticket.event.city,
        tickets: [],
      };
      groups.set(ticket.event.id, group);
    }
    group.tickets.push(ticket);
  }
  return [...groups.values()];
}
