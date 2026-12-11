import { type SectionKind } from '../../venues/data-access/venue.models';
import { type SeatScore, type SeatSuggestion } from './booking.models';

/** Where a suggested block sits, for a one-line label ("Orchestra · Row B · Seats 4–7"). */
export interface BlockPlace {
  sectionKind: SectionKind;
  sectionIndex: number;
  row: string;
  from: number;
  to: number;
}

export function blockPlace(suggestion: SeatSuggestion): BlockPlace | null {
  const seats = suggestion.seats;
  const first = seats[0];
  if (!first) return null;
  const numbers = seats.map((seat) => seat.number);
  return {
    sectionKind: first.sectionKind,
    sectionIndex: first.sectionIndex,
    row: first.row,
    from: Math.min(...numbers),
    to: Math.max(...numbers),
  };
}

export type ScoreReason = 'central' | 'front' | 'price' | 'orphans';

/** Strong points of a block worth telling the buyer, and the one weak point the API scores. */
export function scoreReasons(score: SeatScore): ScoreReason[] {
  const reasons: ScoreReason[] = [];
  if (score.centrality >= 0.8) reasons.push('central');
  if (score.front >= 0.7) reasons.push('front');
  if (score.price >= 0.7) reasons.push('price');
  if (score.orphans > 0) reasons.push('orphans');
  return reasons;
}

/** Clamps the group size to what one booking may hold. */
export function clampQuantity(value: number, max: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(max, Math.max(1, Math.round(value)));
}
