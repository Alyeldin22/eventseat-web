import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type CurrentPrice, currentPrice } from '../../pricing/data-access/price-breakdown';
import { PricingApi } from '../../pricing/data-access/pricing.api';
import { type PriceQuote } from '../../pricing/data-access/pricing.models';
import { seatsByCategory } from '../../venues/data-access/seat-map';
import { type SeatCategory } from '../../venues/data-access/venue.models';
import { type EventDetails } from './event.models';
import { EventsApi } from './events.api';

interface DetailsState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  details: EventDetails | null;
  quote: PriceQuote | null;
  errorKey: string | null;
}

type DetailsResult =
  { ok: true; details: EventDetails; quote: PriceQuote | null } | { ok: false; error: unknown };

export interface PriceRow extends CurrentPrice {
  category: SeatCategory;
  seats: number;
}

@Injectable()
export class EventDetailsStore {
  private readonly api = inject(EventsApi);
  private readonly pricingApi = inject(PricingApi);
  private readonly state = signal<DetailsState>({
    status: 'idle',
    details: null,
    quote: null,
    errorKey: null,
  });
  private readonly requests = new Subject<string>();

  readonly details = computed(() => this.state().details);
  readonly event = computed(() => this.state().details?.event ?? null);
  readonly venue = computed(() => this.state().details?.venue ?? null);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);
  /** Live prices; null when the quote could not be loaded (base prices are shown instead). */
  readonly quote = computed(() => this.state().quote);

  /** One row per seat type that exists in this venue, with its current price for this event. */
  readonly priceRows = computed<PriceRow[]>(() => {
    const { details, quote } = this.state();
    if (!details) return [];
    return seatsByCategory(details.venue.sections).map(({ category, count }) => ({
      category,
      seats: count,
      ...currentPrice(quote, details.event.pricing.tiers, category),
    }));
  });

  constructor() {
    this.requests
      .pipe(
        switchMap((id) =>
          forkJoin({
            details: this.api.details(id),
            // Prices are a bonus: the page still works on base prices without them.
            quote: this.pricingApi.quote(id).pipe(catchError(() => of(null))),
          }).pipe(
            map(({ details, quote }): DetailsResult => ({ ok: true, details, quote })),
            catchError((error: unknown) => of<DetailsResult>({ ok: false, error })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((result) =>
        this.state.set(
          result.ok
            ? { status: 'loaded', details: result.details, quote: result.quote, errorKey: null }
            : { status: 'error', details: null, quote: null, errorKey: errorKeyOf(result.error) },
        ),
      );
  }

  load(id: string): void {
    this.state.set({ status: 'loading', details: null, quote: null, errorKey: null });
    this.requests.next(id);
  }
}
