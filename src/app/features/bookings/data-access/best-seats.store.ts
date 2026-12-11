import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type SeatCategory } from '../../venues/data-access/venue.models';
import { type BestSeatsResult, MAX_SEATS_PER_BOOKING } from './booking.models';
import { clampQuantity } from './best-seats';
import { BookingsApi } from './bookings.api';

interface BestSeatsState {
  quantity: number;
  category: SeatCategory | null;
  status: 'idle' | 'loading' | 'done' | 'error';
  result: BestSeatsResult | null;
  /** Index of the suggestion the buyer put on the map. */
  applied: number | null;
  errorKey: string | null;
}

const INITIAL: BestSeatsState = {
  quantity: 2,
  category: null,
  status: 'idle',
  result: null,
  applied: null,
  errorKey: null,
};

interface SearchRequest {
  eventId: string;
  quantity: number;
  category: SeatCategory | null;
}

type SearchOutcome = { ok: true; result: BestSeatsResult } | { ok: false; error: unknown };

/** "Find the best N seats together": the form state and the latest suggestions. */
@Injectable()
export class BestSeatsStore {
  private readonly api = inject(BookingsApi);
  private readonly state = signal<BestSeatsState>(INITIAL);
  private readonly searches = new Subject<SearchRequest>();

  readonly maxQuantity = MAX_SEATS_PER_BOOKING;
  readonly quantity = computed(() => this.state().quantity);
  readonly category = computed(() => this.state().category);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly hasSearched = computed(() => this.state().status === 'done');
  readonly suggestions = computed(() => this.state().result?.suggestions ?? []);
  readonly currency = computed(() => this.state().result?.currency ?? 'EGP');
  /** Group size of the results shown (the input may have changed since). */
  readonly resultQuantity = computed(() => this.state().result?.quantity ?? 0);
  readonly applied = computed(() => this.state().applied);
  readonly errorKey = computed(() => this.state().errorKey);

  constructor() {
    // switchMap: a new search cancels the previous one, so results never arrive out of order.
    // Errors are caught per search so one failure does not end the stream.
    this.searches
      .pipe(
        switchMap(({ eventId, quantity, category }) =>
          this.api
            .bestSeats(eventId, {
              quantity,
              ...(category ? { categories: [category] } : {}),
              limit: 3,
            })
            .pipe(
              map((result): SearchOutcome => ({ ok: true, result })),
              catchError((error: unknown) => of<SearchOutcome>({ ok: false, error })),
            ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((outcome) =>
        this.state.update((s) =>
          outcome.ok
            ? { ...s, status: 'done', result: outcome.result, applied: null }
            : { ...s, status: 'error', errorKey: errorKeyOf(outcome.error) },
        ),
      );
  }

  setQuantity(value: number): void {
    this.state.update((s) => ({ ...s, quantity: clampQuantity(value, this.maxQuantity) }));
  }

  step(delta: 1 | -1): void {
    this.setQuantity(this.state().quantity + delta);
  }

  setCategory(category: SeatCategory | null): void {
    this.state.update((s) => ({ ...s, category }));
  }

  search(eventId: string): void {
    const { quantity, category } = this.state();
    this.state.update((s) => ({ ...s, status: 'loading', errorKey: null }));
    this.searches.next({ eventId, quantity, category });
  }

  /** Seat ids of a suggestion, remembered as applied. */
  apply(index: number): string[] {
    const suggestion = this.suggestions()[index];
    if (!suggestion) return [];
    this.state.update((s) => ({ ...s, applied: index }));
    return suggestion.seats.map((seat) => seat.seatId);
  }
}
