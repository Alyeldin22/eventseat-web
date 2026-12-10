import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Observable } from 'rxjs';
import { ApiError, errorKeyOf } from '../../../core/http/api-error';
import { ServerClock } from '../../../core/time/server-clock';
import { type Booking, type Timed } from './booking.models';
import { BookingsApi } from './bookings.api';

interface BookingState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  booking: Booking | null;
  busy: 'confirm' | 'cancel' | null;
  errorKey: string | null;
}

/** One booking: checkout while it is held, a receipt afterwards. */
@Injectable()
export class BookingStore {
  private readonly api = inject(BookingsApi);
  private readonly serverClock = inject(ServerClock);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = signal<BookingState>({
    status: 'idle',
    booking: null,
    busy: null,
    errorKey: null,
  });

  readonly booking = computed(() => this.state().booking);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);
  readonly busy = computed(() => this.state().busy);
  readonly isHeld = computed(() => this.state().booking?.status === 'HELD');
  /** The API lists what is allowed next; the UI does not repeat the lifecycle rules. */
  readonly canConfirm = computed(
    () => !!this.state().booking?.actions.includes('confirm') && !this.state().busy,
  );
  readonly canCancel = computed(
    () => !!this.state().booking?.actions.includes('cancel') && !this.state().busy,
  );

  load(id: string): void {
    this.state.update((s) => ({ ...s, status: 'loading', booking: null, errorKey: null }));
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.accept(result),
        error: (error: unknown) =>
          this.state.update((s) => ({ ...s, status: 'error', errorKey: errorKeyOf(error) })),
      });
  }

  /** Re-reads the booking without clearing the page (e.g. when the countdown ends). */
  reload(): void {
    const id = this.state().booking?.id;
    if (!id) return;
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (result) => this.accept(result), error: () => undefined });
  }

  confirm(): void {
    const booking = this.state().booking;
    if (!booking || !this.canConfirm()) return;
    this.run('confirm', this.api.confirm(booking.id));
  }

  cancel(): void {
    const booking = this.state().booking;
    if (!booking || !this.canCancel()) return;
    this.run('cancel', this.api.cancel(booking.id));
  }

  private run(action: 'confirm' | 'cancel', request: Observable<Timed<Booking>>): void {
    this.state.update((s) => ({ ...s, busy: action, errorKey: null }));
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => this.accept(result),
      error: (error: unknown) => {
        this.state.update((s) => ({ ...s, busy: null, errorKey: errorKeyOf(error) }));
        // The booking changed on the server (expired, cancelled elsewhere): show its real state.
        if (error instanceof ApiError && error.status === 409) this.reload();
      },
    });
  }

  private accept({ value, serverTime }: Timed<Booking>): void {
    this.serverClock.sync(serverTime);
    this.state.update((s) => ({ ...s, status: 'ready', booking: value, busy: null }));
  }
}
