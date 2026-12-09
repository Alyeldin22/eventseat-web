import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type Paged, type PaginationMeta } from '../../../core/http/api.types';
import { type EventListQuery, type EventSummary } from './event.models';
import { EventsApi } from './events.api';

type Status = 'idle' | 'loading' | 'loaded' | 'error';

interface EventListState {
  status: Status;
  items: EventSummary[];
  pagination: PaginationMeta | null;
  errorKey: string | null;
}

type ListResult = { ok: true; page: Paged<EventSummary> } | { ok: false; error: unknown };

const initialState: EventListState = {
  status: 'idle',
  items: [],
  pagination: null,
  errorKey: null,
};

/**
 * Signal store for the public event list. The page feeds it the query parsed
 * from the URL; `switchMap` cancels a slower, older search when the user keeps
 * typing, so results never arrive out of order.
 */
@Injectable()
export class EventListStore {
  private readonly api = inject(EventsApi);
  private readonly state = signal<EventListState>(initialState);
  private readonly requests = new Subject<EventListQuery>();
  private lastQuery: EventListQuery | null = null;

  readonly events = computed(() => this.state().items);
  readonly pagination = computed(() => this.state().pagination);
  readonly total = computed(() => this.state().pagination?.total ?? 0);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);
  readonly isEmpty = computed(
    () => this.state().status === 'loaded' && this.state().items.length === 0,
  );

  constructor() {
    this.requests
      .pipe(
        switchMap((query) =>
          this.api.list(query).pipe(
            map((page): ListResult => ({ ok: true, page })),
            catchError((error: unknown) => of<ListResult>({ ok: false, error })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((result) => this.apply(result));
  }

  load(query: EventListQuery): void {
    this.lastQuery = query;
    // Keep the current items while loading so the grid does not flash empty.
    this.state.update((state) => ({ ...state, status: 'loading', errorKey: null }));
    this.requests.next(query);
  }

  retry(): void {
    if (this.lastQuery) this.load(this.lastQuery);
  }

  private apply(result: ListResult): void {
    if (result.ok) {
      this.state.set({
        status: 'loaded',
        items: result.page.items,
        pagination: result.page.pagination,
        errorKey: null,
      });
      return;
    }
    this.state.set({ ...initialState, status: 'error', errorKey: errorKeyOf(result.error) });
  }
}
