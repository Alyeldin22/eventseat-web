import { type Seat, type Section, type SectionKind } from '../../venues/data-access/venue.models';
import { type SeatsChangedMessage } from '../../../core/realtime/realtime.models';
import { type SeatAvailability } from './booking.models';

/** A seat with the row and section it belongs to, for labels and summaries. */
export interface PlacedSeat {
  seat: Seat;
  row: string;
  sectionKind: SectionKind;
  sectionIndex: number;
}

/** Every seat of a map in drawing order, with its row and section. */
export function placeSeats(sections: readonly Section[]): PlacedSeat[] {
  return sections.flatMap((section) =>
    section.rows.flatMap((row) =>
      row.seats.map((seat) => ({
        seat,
        row: row.label,
        sectionKind: section.kind,
        sectionIndex: section.index,
      })),
    ),
  );
}

/** What a seat looks like to the current buyer. */
export type SeatState = 'available' | 'selected' | 'mine' | 'held' | 'sold';

/** Only seats that are not plain "available" are stored, so the map stays small. */
export function seatStates(
  availability: SeatAvailability | null,
  selected: readonly string[],
): Map<string, SeatState> {
  const states = new Map<string, SeatState>();
  for (const id of selected) states.set(id, 'selected');
  if (!availability) return states;
  for (const id of availability.held) states.set(id, 'held');
  for (const id of availability.mine) states.set(id, 'mine');
  for (const id of availability.sold) states.set(id, 'sold');
  return states;
}

/**
 * Applies a live seat delta to an availability snapshot. Pure: returns a new
 * snapshot (or the same one when nothing changed) and never mutates.
 *
 * - `HELD`: someone holds the seats. Held seats the buyer already owns stay
 *   "mine"; the delta does not say whose hold it is, so new ones are "held".
 * - `SOLD`: the seats are gone for good, for everyone.
 * - `FREE`: released, cancelled or expired; the seats are available again.
 */
export function applySeatChange(
  availability: SeatAvailability,
  change: Pick<SeatsChangedMessage, 'seatIds' | 'status'>,
): SeatAvailability {
  const ids = new Set(change.seatIds);
  if (ids.size === 0) return availability;
  const without = (list: readonly string[]) => list.filter((id) => !ids.has(id));
  const withAll = (list: readonly string[]) => [...without(list), ...ids].sort();

  switch (change.status) {
    case 'HELD':
      return { ...availability, held: withAll(availability.held) };
    case 'SOLD':
      return {
        ...availability,
        held: without(availability.held),
        mine: without(availability.mine),
        sold: withAll(availability.sold),
      };
    case 'FREE':
      return {
        ...availability,
        held: without(availability.held),
        mine: without(availability.mine),
        sold: without(availability.sold),
      };
  }
}

export function isSelectable(state: SeatState): boolean {
  return state === 'available' || state === 'selected';
}

export interface ToggleResult {
  selected: string[];
  /** True when the seat was not added because the limit is reached. */
  limitReached: boolean;
}

/** Adds or removes a seat, keeping the selection order and the limit. */
export function toggleSeat(selected: readonly string[], seatId: string, max: number): ToggleResult {
  if (selected.includes(seatId)) {
    return { selected: selected.filter((id) => id !== seatId), limitReached: false };
  }
  if (selected.length >= max) return { selected: [...selected], limitReached: true };
  return { selected: [...selected, seatId], limitReached: false };
}

export type SeatKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End';
export const SEAT_KEYS: readonly string[] = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
];

interface GridRow {
  seats: Seat[];
  /** Whether the seat x coordinate grows with the seat index in this row. */
  rightward: boolean;
}

/**
 * Keyboard navigation over a seat map.
 *
 * The map is a physical plan that is never mirrored, so the arrow keys follow
 * what the user sees: ArrowRight always goes to the seat drawn to the right,
 * whatever the row numbering or the page direction. Home and End follow the
 * reading direction instead: in Arabic, Home is the right-most seat of a row.
 * Up and Down move to the neighbouring row (across sections) and land on the
 * nearest seat, which also works for curved stadium rows.
 */
export class SeatGrid {
  private readonly rows: GridRow[] = [];
  private readonly positions = new Map<string, { row: number; index: number }>();

  constructor(sections: readonly Section[]) {
    for (const section of sections) {
      for (const row of section.rows) {
        if (row.seats.length === 0) continue;
        const seats = [...row.seats].sort((a, b) => a.number - b.number);
        const first = seats[0]!;
        const last = seats[seats.length - 1]!;
        const rowIndex = this.rows.length;
        seats.forEach((seat, index) => this.positions.set(seat.id, { row: rowIndex, index }));
        this.rows.push({ seats, rightward: last.x >= first.x });
      }
    }
  }

  get size(): number {
    return this.positions.size;
  }

  has(seatId: string): boolean {
    return this.positions.has(seatId);
  }

  /** The first seat in reading order, where focus enters the map. */
  first(direction: 'ltr' | 'rtl'): string | null {
    const row = this.rows[0];
    if (!row) return null;
    return this.edge(row, direction === 'ltr' ? 'left' : 'right').id;
  }

  /** The seat focus moves to for `key`, or the same seat at an edge. */
  move(seatId: string, key: SeatKey, direction: 'ltr' | 'rtl'): string {
    const at = this.positions.get(seatId);
    if (!at) return this.first(direction) ?? seatId;
    const row = this.rows[at.row]!;

    switch (key) {
      case 'ArrowRight':
      case 'ArrowLeft': {
        const towardsRight = key === 'ArrowRight';
        const step = towardsRight === row.rightward ? 1 : -1;
        return (row.seats[at.index + step] ?? row.seats[at.index]!).id;
      }
      case 'Home':
        return this.edge(row, direction === 'ltr' ? 'left' : 'right').id;
      case 'End':
        return this.edge(row, direction === 'ltr' ? 'right' : 'left').id;
      case 'ArrowUp':
      case 'ArrowDown': {
        const target = this.rows[at.row + (key === 'ArrowDown' ? 1 : -1)];
        if (!target) return seatId;
        return nearest(target.seats, row.seats[at.index]!).id;
      }
    }
  }

  private edge(row: GridRow, side: 'left' | 'right'): Seat {
    const atStart = (side === 'right') !== row.rightward;
    return atStart ? row.seats[0]! : row.seats[row.seats.length - 1]!;
  }
}

function nearest(seats: readonly Seat[], from: Seat): Seat {
  let best = seats[0]!;
  let bestDistance = Infinity;
  for (const seat of seats) {
    const distance = (seat.x - from.x) ** 2 + (seat.y - from.y) ** 2;
    if (distance < bestDistance) {
      best = seat;
      bestDistance = distance;
    }
  }
  return best;
}
