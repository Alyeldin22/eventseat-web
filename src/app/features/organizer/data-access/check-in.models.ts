import { ApiError } from '../../../core/http/api-error';
import { type Ticket } from '../../tickets/data-access/ticket.models';

/** Mirrors eventseat-api/src/modules/tickets/checkIn.service.ts. */
export interface CheckInSummary {
  eventId: string;
  issued: number;
  checkedIn: number;
  remaining: number;
  voided: number;
  opensAt: string;
  closesAt: string;
}

export interface CheckInResult {
  ticket: Ticket;
  summary: CheckInSummary;
}

/** What the door screen shows after one scan. */
export type ScanOutcome =
  | { kind: 'admitted'; code: string; ticket: Ticket; at: number }
  | {
      kind: 'rejected';
      code: string;
      /** Translation key and its parameters, so staff read the reason in their language. */
      messageKey: string;
      params: Record<string, string>;
      at: number;
    };

/** Rejections the door explains specifically; anything else falls back to `errors.<CODE>`. */
const DOOR_CODES = new Set([
  'TICKET_INVALID',
  'TICKET_NOT_FOUND',
  'TICKET_WRONG_EVENT',
  'TICKET_ALREADY_CHECKED_IN',
  'TICKET_VOID',
  'CHECK_IN_CLOSED',
]);

/**
 * Turns a check-in error into a translatable message. Times stay ISO strings
 * here; the page formats them in the reader's locale.
 */
export function describeRejection(error: unknown): {
  messageKey: string;
  params: Record<string, string>;
} {
  if (!(error instanceof ApiError)) return { messageKey: 'errors.UNKNOWN_ERROR', params: {} };
  if (!DOOR_CODES.has(error.code)) return { messageKey: error.translationKey, params: {} };

  const details =
    typeof error.details === 'object' && error.details !== null
      ? (error.details as Record<string, unknown>)
      : {};
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(details)) {
    if (typeof value === 'string') params[key] = value;
  }
  return { messageKey: `checkIn.rejected.${error.code}`, params };
}

/** Admitted share of the tickets that can still come in, 0..100. */
export function attendancePercent(summary: CheckInSummary | null): number {
  if (!summary || summary.issued === 0) return 0;
  return Math.round((summary.checkedIn / summary.issued) * 100);
}
