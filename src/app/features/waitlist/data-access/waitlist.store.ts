import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiError, errorKeyOf } from '../../../core/http/api-error';
import { MAX_SEATS_PER_BOOKING } from '../../bookings/data-access/booking.models';
import { clampQuantity } from '../../bookings/data-access/best-seats';
import { type WaitlistEntry } from './waitlist.models';
import { WaitlistApi } from './waitlist.api';

interface WaitlistState {
  status: 'idle' | 'loading' | 'ready';
  /** The caller's active entry; null when not on the list. */
  entry: WaitlistEntry | null;
  quantity: number;
  accessible: boolean;
  busy: boolean;
  justLeft: boolean;
  errorKey: string | null;
}

const INITIAL: WaitlistState = {
  status: 'idle',
  entry: null,
  quantity: 2,
  accessible: false,
  busy: false,
  justLeft: false,
  errorKey: null,
};

/** The signed-in buyer's place on one event's waitlist. */
@Injectable()
export class WaitlistStore {
  private readonly api = inject(WaitlistApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = signal<WaitlistState>(INITIAL);

  readonly maxQuantity = MAX_SEATS_PER_BOOKING;
  readonly entry = computed(() => this.state().entry);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly isReady = computed(() => this.state().status === 'ready');
  readonly quantity = computed(() => this.state().quantity);
  readonly accessible = computed(() => this.state().accessible);
  readonly busy = computed(() => this.state().busy);
  readonly justLeft = computed(() => this.state().justLeft);
  readonly errorKey = computed(() => this.state().errorKey);
  readonly isOffered = computed(() => this.state().entry?.status === 'OFFERED');

  load(eventId: string): void {
    this.state.set({ ...INITIAL, status: 'loading' });
    this.api
      .mine(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (entry) => this.state.update((s) => ({ ...s, status: 'ready', entry })),
        error: (error: unknown) =>
          this.state.update((s) => ({
            ...s,
            status: 'ready',
            entry: null,
            // Not being on the list is the normal case, not an error.
            errorKey: isNotFound(error) ? null : errorKeyOf(error),
          })),
      });
  }

  setQuantity(value: number): void {
    this.state.update((s) => ({ ...s, quantity: clampQuantity(value, this.maxQuantity) }));
  }

  setAccessible(accessible: boolean): void {
    this.state.update((s) => ({ ...s, accessible }));
  }

  join(eventId: string): void {
    const { quantity, accessible, busy } = this.state();
    if (busy) return;
    this.state.update((s) => ({ ...s, busy: true, errorKey: null, justLeft: false }));
    this.api
      .join(eventId, { quantity, accessible })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (entry) => this.state.update((s) => ({ ...s, busy: false, entry })),
        error: (error: unknown) => {
          this.state.update((s) => ({ ...s, busy: false, errorKey: errorKeyOf(error) }));
          // Already on the list (another tab): show that entry.
          if (error instanceof ApiError && error.code === 'WAITLIST_ALREADY_JOINED') {
            this.load(eventId);
          }
        },
      });
  }

  leave(eventId: string): void {
    if (this.state().busy) return;
    this.state.update((s) => ({ ...s, busy: true, errorKey: null }));
    this.api
      .leave(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.state.update((s) => ({ ...s, busy: false, entry: null, justLeft: true })),
        error: (error: unknown) =>
          this.state.update((s) => ({ ...s, busy: false, errorKey: errorKeyOf(error) })),
      });
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'NOT_FOUND';
}
