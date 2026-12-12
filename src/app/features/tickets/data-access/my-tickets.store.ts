import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type Paged, type PaginationMeta } from '../../../core/http/api.types';
import { groupByEvent, type Ticket, type TicketStatus } from './ticket.models';
import { TicketsApi } from './tickets.api';

export const MY_TICKETS_PAGE_SIZE = 20;

interface Query {
  status: TicketStatus | null;
  eventId: string | null;
  page: number;
}

interface MyTicketsState extends Query {
  loading: 'idle' | 'loading' | 'loaded' | 'error';
  items: Ticket[];
  pagination: PaginationMeta | null;
  errorKey: string | null;
}

type LoadResult = { ok: true; page: Paged<Ticket> } | { ok: false; error: unknown };

/** The signed-in user's tickets, grouped by event, with status and event filters. */
@Injectable()
export class MyTicketsStore {
  private readonly api = inject(TicketsApi);
  private readonly state = signal<MyTicketsState>({
    loading: 'idle',
    items: [],
    pagination: null,
    status: null,
    eventId: null,
    page: 1,
    errorKey: null,
  });
  private readonly requests = new Subject<Query>();

  readonly groups = computed(() => groupByEvent(this.state().items));
  readonly pagination = computed(() => this.state().pagination);
  readonly status = computed(() => this.state().status);
  readonly eventId = computed(() => this.state().eventId);
  readonly isLoading = computed(() => this.state().loading === 'loading');
  readonly isEmpty = computed(
    () => this.state().loading === 'loaded' && this.state().items.length === 0,
  );
  readonly errorKey = computed(() => this.state().errorKey);

  constructor() {
    this.requests
      .pipe(
        switchMap((query) =>
          this.api.mine({ ...query, limit: MY_TICKETS_PAGE_SIZE }).pipe(
            map((page): LoadResult => ({ ok: true, page })),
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
                loading: 'loaded',
                items: result.page.items,
                pagination: result.page.pagination,
              }
            : { ...s, loading: 'error', items: [], errorKey: errorKeyOf(result.error) },
        ),
      );
  }

  load(query: Partial<Query> = {}): void {
    const { status, eventId } = this.state();
    const next: Query = { status, eventId, page: 1, ...query };
    this.state.update((s) => ({ ...s, ...next, loading: 'loading', errorKey: null }));
    this.requests.next(next);
  }

  goToPage(page: number): void {
    this.load({ page });
  }
}
