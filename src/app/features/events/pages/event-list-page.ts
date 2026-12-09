import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { EventCard } from '../components/event-card';
import { EventFilters } from '../components/event-filters';
import { EventListStore } from '../data-access/event-list.store';
import { paramsFromQuery, queryFromParams } from '../data-access/event-query';
import { type EventListQuery } from '../data-access/event.models';

/**
 * Public catalogue. The URL is the source of truth for filters: inputs are
 * bound from query params, every change navigates, and the store reloads.
 * That makes searches shareable and the back button work.
 */
@Component({
  selector: 'es-event-list-page',
  imports: [TranslocoDirective, EventCard, EventFilters, Pagination],
  providers: [EventListStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="space-y-6">
      <header>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('events.list.title') }}</h1>
        <p class="mt-1 text-slate-600">{{ t('events.list.subtitle') }}</p>
      </header>

      <es-event-filters [query]="query()" (queryChange)="update($event)" />

      <div class="flex items-center justify-between text-sm text-slate-600" aria-live="polite">
        @if (store.isLoading()) {
          <span>{{ t('events.list.loading') }}</span>
        } @else if (store.pagination()) {
          <span data-testid="result-count">{{
            t('events.list.results', { count: store.total() })
          }}</span>
        }
      </div>

      @if (store.errorKey(); as key) {
        <div class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          <p>{{ t(key) }}</p>
          <button
            type="button"
            class="mt-2 font-medium underline"
            data-testid="retry"
            (click)="store.retry()"
          >
            {{ t('events.list.retry') }}
          </button>
        </div>
      } @else if (store.isEmpty()) {
        <p
          class="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600"
          data-testid="empty"
        >
          {{ t('events.list.empty') }}
        </p>
      } @else {
        <ul
          class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          [class.opacity-60]="store.isLoading()"
          [attr.aria-busy]="store.isLoading()"
        >
          @for (event of store.events(); track event.id) {
            <li><es-event-card [event]="event" /></li>
          }
        </ul>
      }

      @if (store.pagination(); as p) {
        <es-pagination
          [page]="p.page"
          [totalPages]="p.totalPages"
          (pageChange)="goToPage($event)"
        />
      }
    </section>
  `,
})
export class EventListPage {
  protected readonly store = inject(EventListStore);
  private readonly router = inject(Router);

  // Query params, bound by the router (withComponentInputBinding).
  readonly q = input<string>();
  readonly category = input<string>();
  readonly city = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  protected readonly query = computed(() =>
    queryFromParams({
      q: this.q(),
      category: this.category(),
      city: this.city(),
      sort: this.sort(),
      page: this.page(),
    }),
  );

  constructor() {
    effect(() => this.store.load(this.query()));
  }

  /** Any filter change starts again from page 1. */
  protected update(change: Partial<EventListQuery>): void {
    this.navigate({ ...this.query(), ...change, page: 1 });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.query(), page });
  }

  private navigate(query: EventListQuery): void {
    void this.router.navigate([], { queryParams: paramsFromQuery(query) });
  }
}
