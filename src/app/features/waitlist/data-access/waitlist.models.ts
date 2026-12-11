/** Mirrors eventseat-api/src/modules/waitlist/waitlist.types.ts. */
export const WAITLIST_STATUSES = ['WAITING', 'OFFERED', 'LEFT', 'EXPIRED'] as const;
export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];

export interface WaitlistEntry {
  id: string;
  eventId: string;
  userId: string;
  quantity: number;
  accessible: boolean;
  status: WaitlistStatus;
  /** 1-based place while WAITING. */
  position: number | null;
  joinedAt: string;
  offeredAt: string | null;
  offerExpiresAt: string | null;
}

export interface JoinWaitlistRequest {
  quantity: number;
  accessible: boolean;
}
