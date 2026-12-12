/** Mirrors eventseat-api/src/realtime/realtime.types.ts. */
export type SeatStatus = 'HELD' | 'SOLD' | 'FREE';

export interface SeatsChangedMessage {
  eventId: string;
  seatIds: string[];
  status: SeatStatus;
  /** ISO time of the change on the server. */
  at: string;
}

export type WatchAck = { ok: true; eventId: string } | { ok: false; code: string };

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected';
