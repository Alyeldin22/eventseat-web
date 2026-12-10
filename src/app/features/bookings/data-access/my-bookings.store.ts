import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type Paged, type PaginationMeta } from '../../../core/http/api.types';
import { type Booking, type BookingStatus } from './booking.models';
import { BookingsApi } from './bookings.api';

export const MY_BOOKINGS_PAGE_SIZE = 10;

interface MyBookingsState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  items: Booking[];
  pagination: PaginationMeta | null;
  filter: BookingStatus | null;
  errorKey: string | null;
}

interface Query {
  filter: BookingStatus | null;
  page: number;
}

type LoadResult = { ok: true; page: Paged<Booking> } | { ok: false; error: unknown };

/** The signed-in user's bookings, newest first, with a status filter. */
@Injectable()
export class MyBookingsStore {
  private readonly api = inject(BookingsApi);
  private readonly state = signal<MyBookingsState>({
    status: 'idle',
    items: [],
    pagination: null,
    filter: null,
    errorKey: null,
  });
  private readonly requests = new Subject<Query>();

  readonly bookings = computed(() => this.state().items);
  readonly pagination = computed(() => this.state().pagination);
  readonly filter = computed(() => this.state().filter);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly isEmpty = computed(
    () => this.state().status === 'loaded' && this.state().items.length === 0,
  );
  readonly errorKey = computed(() => this.state().errorKey);

  constructor() {
    this.requests
      .pipe(
        // A newer filter or page cancels the request still in flight.
        switchMap(({ filter, page }) =>
          this.api
            .mine({
              page,
              limit: MY_BOOKINGS_PAGE_SIZE,
              ...(filter ? { statuses: [filter] } : {}),
            })
            .pipe(
              map((result): LoadResult => ({ ok: true, page: result })),
              catchError((error: unknown) => of<LoadResult>({ ok: false, error })),
            ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((result) =>
        this.state.update((s) =>
          result.ok
            ? {
                ...s,
                status: 'loaded',
                items: result.page.items,
                pagination: result.page.pagination,
              }
            : { ...s, status: 'error', items: [], errorKey: errorKeyOf(result.error) },
        ),
      );
  }

  load(filter: BookingStatus | null = this.state().filter, page = 1): void {
    this.state.update((s) => ({ ...s, status: 'loading', filter, errorKey: null }));
    this.requests.next({ filter, page });
  }

  goToPage(page: number): void {
    this.load(this.state().filter, page);
  }
}
