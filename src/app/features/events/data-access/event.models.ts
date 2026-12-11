import { type PricingStrategyConfig } from '../../pricing/data-access/pricing.models';
import {
  type LayoutType,
  type SeatCategory,
  type Venue,
} from '../../venues/data-access/venue.models';

/** Mirrors eventseat-api/src/modules/events/event.types.ts. */
export const EVENT_CATEGORIES = [
  'CONCERT',
  'THEATER',
  'SPORTS',
  'CONFERENCE',
  'COMEDY',
  'FESTIVAL',
  'OTHER',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_STATUSES = ['DRAFT', 'PUBLISHED', 'CANCELLED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const CURRENCIES = ['EGP', 'USD', 'EUR', 'SAR', 'AED'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const EVENT_SORTS = ['date', '-date', 'price', '-price', 'newest'] as const;
export type EventSort = (typeof EVENT_SORTS)[number];

/**
 * Prices are integers in minor units (piastres, cents). The tiers are base
 * prices; `strategy` says how they move with demand and time.
 */
export interface EventPricing {
  currency: Currency;
  tiers: Partial<Record<SeatCategory, number>> & { STANDARD: number };
  strategy: PricingStrategyConfig;
}

/** What the organizer sends; the API uses fixed pricing when `strategy` is left out. */
export type EventPricingInput = Omit<EventPricing, 'strategy'> & {
  strategy?: PricingStrategyConfig;
};

export interface EventVenueSnapshot {
  id: string;
  name: string;
  city: string;
  layoutType: LayoutType;
  capacity: number;
}

export interface EventSummary {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  organizerId: string;
  venue: EventVenueSnapshot;
  startsAt: string;
  endsAt: string;
  pricing: EventPricing;
  priceFrom: number;
  imageUrl: string | null;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventDetails {
  event: EventSummary;
  venue: Venue;
}

export interface EventListQuery {
  q?: string;
  categories?: EventCategory[];
  city?: string;
  sort?: EventSort;
  page?: number;
  limit?: number;
}

export interface MyEventsQuery {
  q?: string;
  statuses?: EventStatus[];
  page?: number;
  limit?: number;
}

export interface EventWriteRequest {
  title: string;
  description: string;
  category: EventCategory;
  venueId: string;
  startsAt: string;
  endsAt: string;
  pricing: EventPricingInput;
  imageUrl: string | null;
  tags: string[];
}

export interface CreateEventRequest extends EventWriteRequest {
  publish: boolean;
}

export type UpdateEventRequest = Partial<EventWriteRequest>;

/** Base price of a seat category, falling back to STANDARD like the API does. */
export function priceFor(pricing: Pick<EventPricing, 'tiers'>, category: SeatCategory): number {
  return pricing.tiers[category] ?? pricing.tiers.STANDARD;
}
