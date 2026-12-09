import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { seatsByCategory } from '../../venues/data-access/seat-map';
import { type SeatCategory } from '../../venues/data-access/venue.models';
import { type EventDetails, priceFor } from './event.models';
import { EventsApi } from './events.api';

interface DetailsState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  details: EventDetails | null;
  errorKey: string | null;
}

type DetailsResult = { ok: true; details: EventDetails } | { ok: false; error: unknown };

export interface PriceRow {
  category: SeatCategory;
  seats: number;
  price: number;
}

@Injectable()
export class EventDetailsStore {
  private readonly api = inject(EventsApi);
  private readonly state = signal<DetailsState>({ status: 'idle', details: null, errorKey: null });
  private readonly requests = new Subject<string>();

  readonly details = computed(() => this.state().details);
  readonly event = computed(() => this.state().details?.event ?? null);
  readonly venue = computed(() => this.state().details?.venue ?? null);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);

  /** One row per seat type that exists in this venue, with its price for this event. */
  readonly priceRows = computed<PriceRow[]>(() => {
    const details = this.state().details;
    if (!details) return [];
    return seatsByCategory(details.venue.sections).map(({ category, count }) => ({
      category,
      seats: count,
      price: priceFor(details.event.pricing, category),
    }));
  });

  constructor() {
    this.requests
      .pipe(
        switchMap((id) =>
          this.api.details(id).pipe(
            map((details): DetailsResult => ({ ok: true, details })),
            catchError((error: unknown) => of<DetailsResult>({ ok: false, error })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((result) =>
        this.state.set(
          result.ok
            ? { status: 'loaded', details: result.details, errorKey: null }
            : { status: 'error', details: null, errorKey: errorKeyOf(result.error) },
        ),
      );
  }

  load(id: string): void {
    this.state.set({ status: 'loading', details: null, errorKey: null });
    this.requests.next(id);
  }
}
