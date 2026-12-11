import { type Paged } from '../app/core/http/api.types';
import {
  type EventDetails,
  type EventSummary,
} from '../app/features/events/data-access/event.models';
import { type Venue } from '../app/features/venues/data-access/venue.models';

export function eventSummary(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: 'e1',
    title: 'Cairo Jazz Night',
    description: 'Live jazz by the Nile.',
    category: 'CONCERT',
    status: 'PUBLISHED',
    organizerId: 'u1',
    venue: {
      id: 'v1',
      name: 'Cairo Opera House',
      city: 'Cairo',
      layoutType: 'THEATER',
      capacity: 4,
    },
    startsAt: '2026-12-20T18:00:00.000Z',
    endsAt: '2026-12-20T21:00:00.000Z',
    pricing: {
      currency: 'EGP',
      tiers: { STANDARD: 50_000, VIP: 150_000 },
      strategy: { type: 'FIXED' },
    },
    priceFrom: 50_000,
    imageUrl: null,
    tags: ['jazz'],
    publishedAt: '2026-12-09T10:00:00.000Z',
    createdAt: '2026-12-09T10:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
    ...overrides,
  };
}

export function venue(overrides: Partial<Venue> = {}): Venue {
  return {
    id: 'v1',
    name: 'Cairo Opera House',
    city: 'Cairo',
    address: 'Zamalek',
    layoutType: 'THEATER',
    capacity: 4,
    ownerId: 'u1',
    layout: {
      type: 'THEATER',
      orchestraRows: 2,
      balconyRows: 0,
      seatsPerRow: 2,
      rowWidening: 0,
      premiumRows: 0,
    },
    sections: [
      {
        code: 'ORC',
        kind: 'ORCHESTRA',
        index: 1,
        name: 'Orchestra',
        rows: [
          {
            label: 'A',
            seats: [
              { id: 'ORC-A-1', number: 1, category: 'VIP', x: -0.5, y: 0 },
              { id: 'ORC-A-2', number: 2, category: 'VIP', x: 0.5, y: 0 },
            ],
          },
          {
            label: 'B',
            seats: [
              { id: 'ORC-B-1', number: 1, category: 'ACCESSIBLE', x: -0.5, y: 1 },
              { id: 'ORC-B-2', number: 2, category: 'STANDARD', x: 0.5, y: 1 },
            ],
          },
        ],
      },
    ],
    ...overrides,
  };
}

export function eventDetails(overrides: Partial<EventSummary> = {}): EventDetails {
  return { event: eventSummary(overrides), venue: venue() };
}

export function page<T>(
  items: T[],
  pageNumber = 1,
  totalPages = 1,
  total = items.length,
): Paged<T> {
  return { items, pagination: { page: pageNumber, limit: 12, total, totalPages } };
}
