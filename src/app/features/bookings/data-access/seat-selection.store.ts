import { computed, DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  EMPTY,
  filter,
  forkJoin,
  interval,
  of,
  Subject,
  type Subscription,
  switchMap,
} from 'rxjs';
import { ApiError, errorKeyOf } from '../../../core/http/api-error';
import { type SeatsChangedMessage } from '../../../core/realtime/realtime.models';
import { RealtimeService } from '../../../core/realtime/realtime.service';
import { ServerClock } from '../../../core/time/server-clock';
import { type EventDetails } from '../../events/data-access/event.models';
import { EventsApi } from '../../events/data-access/events.api';
import { type CurrentPrice, currentPrice } from '../../pricing/data-access/price-breakdown';
import { PricingApi } from '../../pricing/data-access/pricing.api';
import { type PriceQuote } from '../../pricing/data-access/pricing.models';
import { seatsByCategory } from '../../venues/data-access/seat-map';
import { MAX_SEATS_PER_BOOKING, type SeatAvailability } from './booking.models';
import { BookingsApi } from './bookings.api';
import {
  applySeatChange,
  type PlacedSeat,
  placeSeats,
  seatStates,
  toggleSeat,
} from './seat-selection';

/**
 * How often the seat map re-reads availability while the live connection is
 * down (a fallback; live updates arrive over Socket.io). 0 disables polling.
 */
export const SEAT_POLL_INTERVAL_MS = new InjectionToken<number>('SEAT_POLL_INTERVAL_MS', {
  providedIn: 'root',
  factory: () => 15_000,
});

interface SelectionState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  details: EventDetails | null;
  availability: SeatAvailability | null;
  /** Live prices; null falls back to the base prices. */
  quote: PriceQuote | null;
  selected: string[];
  holding: boolean;
  limitReached: boolean;
  takenSeats: string[];
  activeHoldId: string | null;
  errorKey: string | null;
  /** Server time of the last availability snapshot; older live messages are already in it. */
  snapshotAt: number;
}

/** Wait this long after the last sale or release before re-reading demand-based prices. */
export const PRICE_REFRESH_DEBOUNCE_MS = 1_500;

const INITIAL: SelectionState = {
  status: 'idle',
  details: null,
  availability: null,
  quote: null,
  selected: [],
  holding: false,
  limitReached: false,
  takenSeats: [],
  activeHoldId: null,
  errorKey: null,
  snapshotAt: 0,
};

export interface SelectedSeat extends PlacedSeat, CurrentPrice {}

/** Seat selection for one event: availability, the buyer's picks and the hold request. */
@Injectable()
export class SeatSelectionStore {
  private readonly eventsApi = inject(EventsApi);
  private readonly bookingsApi = inject(BookingsApi);
  private readonly pricingApi = inject(PricingApi);
  private readonly serverClock = inject(ServerClock);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pollMs = inject(SEAT_POLL_INTERVAL_MS);
  private readonly realtime = inject(RealtimeService);
  private readonly state = signal<SelectionState>(INITIAL);
  private readonly priceRefresh$ = new Subject<string>();
  private polling: Subscription | null = null;
  private live: Subscription | null = null;

  constructor() {
    this.priceRefresh$
      .pipe(
        debounceTime(PRICE_REFRESH_DEBOUNCE_MS),
        switchMap((eventId) => this.pricingApi.quote(eventId).pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((quote) => this.state.update((s) => ({ ...s, quote })));
  }

  readonly maxSeats = MAX_SEATS_PER_BOOKING;
  readonly details = computed(() => this.state().details);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly isReady = computed(() => this.state().status === 'ready');
  readonly errorKey = computed(() => this.state().errorKey);
  readonly holding = computed(() => this.state().holding);
  readonly limitReached = computed(() => this.state().limitReached);
  readonly takenSeats = computed(() => this.state().takenSeats);
  readonly activeHoldId = computed(() => this.state().activeHoldId);
  readonly selectedIds = computed(() => this.state().selected);
  /** True while seat changes arrive live; otherwise the map falls back to polling. */
  readonly isLive = this.realtime.isLive;

  readonly states = computed(() => seatStates(this.state().availability, this.state().selected));

  private readonly placed = computed(() => {
    const details = this.state().details;
    return new Map(
      details ? placeSeats(details.venue.sections).map((p) => [p.seat.id, p] as const) : [],
    );
  });

  /** Picked seats in the order they were picked, with their current price. */
  readonly selectedSeats = computed<SelectedSeat[]>(() => {
    const { details, quote } = this.state();
    if (!details) return [];
    const tiers = details.event.pricing.tiers;
    return this.state().selected.flatMap((id) => {
      const placed = this.placed().get(id);
      return placed ? [{ ...placed, ...currentPrice(quote, tiers, placed.seat.category) }] : [];
    });
  });
  readonly total = computed(() => this.selectedSeats().reduce((sum, s) => sum + s.price, 0));
  readonly baseTotal = computed(() =>
    this.selectedSeats().reduce((sum, s) => sum + s.basePrice, 0),
  );
  /** Seat types that exist in this venue, for the best-seats filter. */
  readonly categories = computed(() => {
    const details = this.state().details;
    return details ? seatsByCategory(details.venue.sections).map((c) => c.category) : [];
  });
  readonly currency = computed(() => this.state().details?.event.pricing.currency ?? 'EGP');

  /** Published and not started yet (by the server's clock). */
  readonly isOnSale = computed(() => {
    const event = this.state().details?.event;
    return (
      !!event && event.status === 'PUBLISHED' && Date.parse(event.startsAt) > this.serverClock.now()
    );
  });
  readonly canHold = computed(
    () => this.isOnSale() && this.state().selected.length > 0 && !this.state().holding,
  );

  load(eventId: string): void {
    this.state.set({ ...INITIAL, status: 'loading' });
    forkJoin({
      details: this.eventsApi.details(eventId),
      seats: this.bookingsApi.availability(eventId),
      quote: this.pricingApi.quote(eventId).pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ details, seats, quote }) => {
          this.serverClock.sync(seats.serverTime);
          this.state.update((s) => ({
            ...s,
            status: 'ready',
            details,
            availability: seats.value,
            quote,
            snapshotAt: timeOf(seats.serverTime),
          }));
          this.startLive(eventId);
          this.startPolling(eventId);
        },
        error: (error: unknown) =>
          this.state.update((s) => ({ ...s, status: 'error', errorKey: errorKeyOf(error) })),
      });
  }

  /** Re-reads availability and drops picks that someone else took meanwhile. */
  refresh(): void {
    const eventId = this.state().details?.event.id;
    if (!eventId) return;
    this.bookingsApi
      .availability(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ value, serverTime }) => {
          this.serverClock.sync(serverTime);
          const taken = new Set([...value.held, ...value.sold]);
          this.state.update((s) => ({
            ...s,
            availability: value,
            selected: s.selected.filter((id) => !taken.has(id)),
            snapshotAt: timeOf(serverTime),
          }));
        },
        // A failed background refresh keeps the last known map.
        error: () => undefined,
      });
    // Demand pricing moves as seats sell, so prices are refreshed with the map.
    this.pricingApi
      .quote(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quote) => this.state.update((s) => ({ ...s, quote })),
        error: () => undefined,
      });
  }

  toggle(seatId: string): void {
    this.state.update((s) => {
      const result = toggleSeat(s.selected, seatId, this.maxSeats);
      return {
        ...s,
        selected: result.selected,
        limitReached: result.limitReached,
        takenSeats: [],
        errorKey: null,
      };
    });
  }

  /** Replaces the selection, e.g. with a best-seats suggestion. Taken seats are skipped. */
  selectSeats(seatIds: readonly string[]): void {
    const states = this.states();
    const free = seatIds.filter((id) => {
      const state = states.get(id);
      return this.placed().has(id) && (state === undefined || state === 'selected');
    });
    this.state.update((s) => ({
      ...s,
      selected: free.slice(0, this.maxSeats),
      limitReached: free.length > this.maxSeats,
      takenSeats: seatIds.filter((id) => !free.includes(id)),
      errorKey: null,
    }));
  }

  remove(seatId: string): void {
    this.state.update((s) => ({
      ...s,
      selected: s.selected.filter((id) => id !== seatId),
      limitReached: false,
    }));
  }

  clear(): void {
    this.state.update((s) => ({ ...s, selected: [], limitReached: false, takenSeats: [] }));
  }

  /** Holds the picked seats, then continues to checkout. */
  hold(): void {
    const { details, selected } = this.state();
    if (!details || !this.canHold()) return;
    this.state.update((s) => ({
      ...s,
      holding: true,
      errorKey: null,
      takenSeats: [],
      activeHoldId: null,
    }));
    this.bookingsApi
      .hold({ eventId: details.event.id, seatIds: selected })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ value, serverTime }) => {
          this.serverClock.sync(serverTime);
          this.state.update((s) => ({ ...s, holding: false }));
          void this.router.navigate(['/bookings', value.id]);
        },
        error: (error: unknown) => this.onHoldError(error),
      });
  }

  private onHoldError(error: unknown): void {
    const details = error instanceof ApiError ? (error.details as Record<string, unknown>) : {};
    if (error instanceof ApiError && error.code === 'SEATS_UNAVAILABLE') {
      const taken = Array.isArray(details?.['seatIds']) ? (details['seatIds'] as string[]) : [];
      this.state.update((s) => ({
        ...s,
        holding: false,
        takenSeats: taken,
        selected: s.selected.filter((id) => !taken.includes(id)),
      }));
      this.refresh();
      return;
    }
    if (error instanceof ApiError && error.code === 'HOLD_ALREADY_ACTIVE') {
      const bookingId = typeof details?.['bookingId'] === 'string' ? details['bookingId'] : null;
      this.state.update((s) => ({ ...s, holding: false, activeHoldId: bookingId }));
      return;
    }
    this.state.update((s) => ({ ...s, holding: false, errorKey: errorKeyOf(error) }));
  }

  /**
   * Live seat changes for this event. A picked seat someone else takes is
   * dropped from the selection and named in the "taken" notice. After a
   * reconnect the snapshot is reloaded, since pushes sent while offline are lost.
   */
  private startLive(eventId: string): void {
    this.live?.unsubscribe();
    const feed = this.realtime
      .seatChanges(eventId)
      .subscribe((change) => this.applyLiveChange(change));
    feed.add(this.realtime.reconnected().subscribe(() => this.refresh()));
    this.live = feed;
    this.destroyRef.onDestroy(() => feed.unsubscribe());
  }

  private applyLiveChange(change: SeatsChangedMessage): void {
    const { availability, snapshotAt, holding, details } = this.state();
    if (!availability || !details || timeOf(change.at) < snapshotAt) return;

    const takenNow =
      change.status === 'FREE' || holding
        ? [] // While our own hold is in flight, its HELD echo must not undo the picks.
        : this.state().selected.filter((id) => change.seatIds.includes(id));
    this.state.update((s) => ({
      ...s,
      availability: applySeatChange(availability, change),
      selected: s.selected.filter((id) => !takenNow.includes(id)),
      takenSeats: takenNow.length ? takenNow : s.takenSeats,
    }));
    // Demand pricing moves with occupancy.
    if (change.status !== 'HELD') this.priceRefresh$.next(details.event.id);
  }

  private startPolling(eventId: string): void {
    this.polling?.unsubscribe();
    if (this.pollMs <= 0) return;
    this.polling = interval(this.pollMs)
      .pipe(
        filter(
          () =>
            !this.realtime.isLive() &&
            !this.state().holding &&
            this.state().details?.event.id === eventId,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.refresh());
  }
}

/** Epoch ms of a server timestamp; unknown times never hide a live message. */
function timeOf(iso: string | null): number {
  const ms = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(ms) ? 0 : ms;
}
