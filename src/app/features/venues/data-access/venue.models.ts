/** Mirrors eventseat-api/src/modules/venues/venue.types.ts. */
export const LAYOUT_TYPES = ['THEATER', 'STADIUM', 'FLAT'] as const;
export type LayoutType = (typeof LAYOUT_TYPES)[number];

export const SEAT_CATEGORIES = ['STANDARD', 'PREMIUM', 'VIP', 'ACCESSIBLE'] as const;
export type SeatCategory = (typeof SEAT_CATEGORIES)[number];

export type SectionKind = 'ORCHESTRA' | 'BALCONY' | 'STAND' | 'FLOOR';

export interface Seat {
  id: string;
  number: number;
  category: SeatCategory;
  x: number;
  y: number;
}

export interface SeatRow {
  label: string;
  seats: Seat[];
}

export interface Section {
  code: string;
  kind: SectionKind;
  index: number;
  name: string;
  rows: SeatRow[];
}

export interface TheaterLayoutConfig {
  type: 'THEATER';
  orchestraRows: number;
  balconyRows: number;
  seatsPerRow: number;
  rowWidening: number;
  premiumRows: number;
}

export interface StadiumLayoutConfig {
  type: 'STADIUM';
  stands: number;
  rowsPerStand: number;
  seatsPerRow: number;
  vipStands: number[];
}

export interface FlatLayoutConfig {
  type: 'FLAT';
  rows: number;
  seatsPerRow: number;
  aisleEvery: number;
}

export type LayoutConfig = TheaterLayoutConfig | StadiumLayoutConfig | FlatLayoutConfig;

export interface VenueSummary {
  id: string;
  name: string;
  city: string;
  address: string;
  layoutType: LayoutType;
  capacity: number;
  ownerId: string;
}

export interface Venue extends VenueSummary {
  layout: LayoutConfig;
  sections: Section[];
}

export interface VenueLayoutPreview {
  sections: Section[];
  capacity: number;
}

export interface CreateVenueRequest {
  name: string;
  city: string;
  address: string;
  layout: LayoutConfig;
}

export interface VenueListQuery {
  q?: string;
  city?: string;
  mine?: boolean;
  page?: number;
  limit?: number;
}
