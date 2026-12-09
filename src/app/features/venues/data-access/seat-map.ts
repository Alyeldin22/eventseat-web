import { SEAT_CATEGORIES, type Seat, type SeatCategory, type Section } from './venue.models';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function allSeats(sections: readonly Section[]): Seat[] {
  return sections.flatMap((section) => section.rows.flatMap((row) => row.seats));
}

/** Seats per category, in the canonical category order, skipping absent ones. */
export function seatsByCategory(
  sections: readonly Section[],
): { category: SeatCategory; count: number }[] {
  const counts = new Map<SeatCategory, number>();
  for (const seat of allSeats(sections)) {
    counts.set(seat.category, (counts.get(seat.category) ?? 0) + 1);
  }
  return SEAT_CATEGORIES.filter((c) => counts.has(c)).map((category) => ({
    category,
    count: counts.get(category) ?? 0,
  }));
}

/** Bounding box of all seat coordinates; an empty map gets a unit box. */
export function seatBounds(sections: readonly Section[]): Bounds {
  const seats = allSeats(sections);
  if (seats.length === 0) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const { x, y } of seats) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY };
}

/** SVG `viewBox` around the seats with `padding` units on every side (plus `top` extra). */
export function viewBoxFor(bounds: Bounds, padding = 2, top = 0): string {
  const x = bounds.minX - padding;
  const y = bounds.minY - padding - top;
  const width = bounds.maxX - bounds.minX + padding * 2;
  const height = bounds.maxY - bounds.minY + padding * 2 + top;
  return [x, y, width, height].map((n) => Math.round(n * 100) / 100).join(' ');
}

/** Fill colour per seat category, shared by the map and its legend. */
export const SEAT_COLORS: Record<SeatCategory, string> = {
  STANDARD: '#6366f1',
  PREMIUM: '#f59e0b',
  VIP: '#e11d48',
  ACCESSIBLE: '#0d9488',
};
