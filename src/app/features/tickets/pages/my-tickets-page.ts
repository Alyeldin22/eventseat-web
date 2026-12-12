import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { TicketStatusBadge } from '../components/ticket-status-badge';
import { MyTicketsStore } from '../data-access/my-tickets.store';
import { TICKET_STATUSES, type TicketStatus } from '../data-access/ticket.models';

@Component({
  selector: 'es-my-tickets-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, Pagination, TicketStatusBadge],
  providers: [MyTicketsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-4xl space-y-6">
      <header class="space-y-1">
        <h1 class="text-2xl font-bold tracking-tight">{{ t('tickets.list.title') }}</h1>
        <p class="text-slate-600">{{ t('tickets.list.subtitle') }}</p>
      </header>

      <div role="group" [attr.aria-label]="t('tickets.list.filter')" class="flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-full border px-3 py-1 text-sm font-medium"
          [class]="chip(store.status() === null)"
          [attr.aria-pressed]="store.status() === null"
          (click)="store.load({ status: null })"
        >
          {{ t('tickets.list.all') }}
        </button>
        @for (status of statuses; track status) {
          <button
            type="button"
            class="rounded-full border px-3 py-1 text-sm font-medium"
            [class]="chip(store.status() === status)"
            [attr.aria-pressed]="store.status() === status"
            [attr.data-testid]="'filter-' + status"
            (click)="filterBy(status)"
          >
            {{ t('tickets.status.' + status) }}
          </button>
        }
        @if (store.eventId()) {
          <a
            routerLink="/tickets"
            class="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700"
            data-testid="clear-event"
            >{{ t('tickets.list.allEvents') }} ✕</a
          >
        }
      </div>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('tickets.list.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          {{ t(key) }}
        </p>
      }
      @if (store.isEmpty()) {
        <div class="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <p class="text-slate-600" data-testid="empty">{{ t('tickets.list.empty') }}</p>
          <a
            routerLink="/events"
            class="mt-3 inline-block font-semibold text-indigo-700 hover:underline"
            >{{ t('tickets.list.browse') }}</a
          >
        </div>
      }

      @for (group of store.groups(); track group.eventId) {
        <article
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          data-testid="ticket-group"
        >
          <header class="border-b border-slate-100 bg-slate-50 px-5 py-3">
            <h2 class="font-semibold">{{ group.title }}</h2>
            <p class="text-sm text-slate-600">
              <time [attr.datetime]="group.startsAt">{{
                group.startsAt | date: 'medium' : undefined : language.current()
              }}</time>
              · {{ group.venueName }}, {{ group.city }}
            </p>
          </header>
          <ul class="divide-y divide-slate-100">
            @for (ticket of group.tickets; track ticket.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p class="font-medium">
                    {{
                      t('bookings.seatName', {
                        section: t('venues.sections.' + ticket.seat.sectionKind, {
                          index: ticket.seat.sectionIndex,
                        }),
                        row: ticket.seat.row,
                        number: ticket.seat.number,
                      })
                    }}
                  </p>
                  <p class="font-mono text-xs tracking-wider text-slate-500" dir="ltr">
                    {{ ticket.shortCode }}
                  </p>
                </div>
                <div class="flex items-center gap-3">
                  <es-ticket-status-badge [status]="ticket.status" />
                  <a
                    [routerLink]="['/tickets', ticket.id]"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                    data-testid="open-ticket"
                    >{{ t('tickets.list.show') }}</a
                  >
                </div>
              </li>
            }
          </ul>
        </article>
      }

      @if (store.pagination(); as p) {
        <es-pagination
          [page]="p.page"
          [totalPages]="p.totalPages"
          (pageChange)="store.goToPage($event)"
        />
      }
    </section>
  `,
})
export class MyTicketsPage {
  /** `?event=` query param: show one event's tickets (e.g. from a booking page). */
  readonly event = input<string | undefined>();

  protected readonly store = inject(MyTicketsStore);
  protected readonly language = inject(LanguageService);
  protected readonly statuses = TICKET_STATUSES;

  constructor() {
    effect(() => {
      const eventId = this.event() ?? null;
      // The store reads its own state while loading; only the query param should re-run this.
      untracked(() => this.store.load({ eventId }));
    });
  }

  protected filterBy(status: TicketStatus): void {
    this.store.load({ status });
  }

  protected chip(active: boolean): string {
    return active
      ? 'border-indigo-600 bg-indigo-600 text-white'
      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50';
  }
}
