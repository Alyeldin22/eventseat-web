import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, type Observable, of, Subject, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { type Paged, type PaginationMeta } from '../../../core/http/api.types';
import { type EventStatus, type EventSummary } from '../../events/data-access/event.models';
import { EventsApi } from '../../events/data-access/events.api';

export const ORGANIZER_PAGE_SIZE = 10;

type Action = 'publish' | 'cancel' | 'remove';

const DONE_KEYS: Record<Action, string> = {
  publish: 'organizer.done.published',
  cancel: 'organizer.done.cancelled',
  remove: 'organizer.done.deleted',
};

interface OrganizerState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  items: EventSummary[];
  pagination: PaginationMeta | null;
  filter: EventStatus | null;
  page: number;
  busyId: string | null;
  errorKey: string | null;
  noticeKey: string | null;
}

interface Query {
  filter: EventStatus | null;
  page: number;
}

type LoadResult = { ok: true; page: Paged<EventSummary> } | { ok: false; error: unknown };

/** The organizer's own events (every status) and the actions on them. */
@Injectable()
export class OrganizerEventsStore {
  private readonly api = inject(EventsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = signal<OrganizerState>({
    status: 'idle',
    items: [],
    pagination: null,
    filter: null,
    page: 1,
    busyId: null,
    errorKey: null,
    noticeKey: null,
  });
  private readonly requests = new Subject<Query>();

  readonly events = computed(() => this.state().items);
  readonly pagination = computed(() => this.state().pagination);
  readonly filter = computed(() => this.state().filter);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly isEmpty = computed(
    () => this.state().status === 'loaded' && this.state().items.length === 0,
  );
  readonly busyId = computed(() => this.state().busyId);
  readonly errorKey = computed(() => this.state().errorKey);
  readonly noticeKey = computed(() => this.state().noticeKey);

  constructor() {
    this.requests
      .pipe(
        switchMap(({ filter, page }) =>
          this.api
            .mine({
              ...(filter ? { statuses: [filter] } : {}),
              page,
              limit: ORGANIZER_PAGE_SIZE,
            })
            .pipe(
              map((result): LoadResult => ({ ok: true, page: result })),
              catchError((error: unknown) => of<LoadResult>({ ok: false, error })),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) =>
        this.state.update((state) =>
          result.ok
            ? {
                ...state,
                status: 'loaded',
                items: result.page.items,
                pagination: result.page.pagination,
              }
            : { ...state, status: 'error', items: [], errorKey: errorKeyOf(result.error) },
        ),
      );
  }

  load(filter: EventStatus | null = this.state().filter, page = 1): void {
    this.state.update((state) => ({ ...state, status: 'loading', filter, page, errorKey: null }));
    this.requests.next({ filter, page });
  }

  goToPage(page: number): void {
    this.load(this.state().filter, page);
  }

  publish(id: string): void {
    this.run(id, 'publish', this.api.publish(id));
  }

  cancel(id: string): void {
    this.run(id, 'cancel', this.api.cancel(id));
  }

  remove(id: string): void {
    this.run(id, 'remove', this.api.remove(id));
  }

  private run(id: string, action: Action, request: Observable<unknown>): void {
    this.state.update((state) => ({ ...state, busyId: id, errorKey: null, noticeKey: null }));
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.state.update((state) => ({ ...state, busyId: null, noticeKey: DONE_KEYS[action] }));
        this.load(this.state().filter, this.state().page);
      },
      error: (error: unknown) =>
        this.state.update((state) => ({ ...state, busyId: null, errorKey: errorKeyOf(error) })),
    });
  }
}
