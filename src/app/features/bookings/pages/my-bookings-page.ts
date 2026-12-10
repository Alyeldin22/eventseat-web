import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { BookingStatusBadge } from '../components/booking-status-badge';
import { BOOKING_STATUSES } from '../data-access/booking.models';
import { MyBookingsStore } from '../data-access/my-bookings.store';

@Component({
  selector: 'es-my-bookings-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, MoneyPipe, Pagination, BookingStatusBadge],
  providers: [MyBookingsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-4xl space-y-6">
      <h1 class="text-2xl font-bold tracking-tight">{{ t('bookings.list.title') }}</h1>

      <div role="group" [attr.aria-label]="t('bookings.list.filter')" class="flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-full border px-3 py-1 text-sm font-medium"
          [class]="chip(store.filter() === null)"
          [attr.aria-pressed]="store.filter() === null"
          (click)="store.load(null)"
        >
          {{ t('bookings.list.all') }}
        </button>
        @for (status of statuses; track status) {
          <button
            type="button"
            class="rounded-full border px-3 py-1 text-sm font-medium"
            [class]="chip(store.filter() === status)"
            [attr.aria-pressed]="store.filter() === status"
            [attr.data-testid]="'filter-' + status"
            (click)="store.load(status)"
          >
            {{ t('bookings.status.' + status) }}
          </button>
        }
      </div>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('bookings.list.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          {{ t(key) }}
        </p>
      }
      @if (store.isEmpty()) {
        <div class="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <p class="text-slate-600" data-testid="empty">{{ t('bookings.list.empty') }}</p>
          <a
            routerLink="/events"
            class="mt-3 inline-block font-semibold text-indigo-700 hover:underline"
            >{{ t('bookings.list.browse') }}</a
          >
        </div>
      }

      <ul class="space-y-3" data-testid="bookings">
        @for (b of store.bookings(); track b.id) {
          <li
            class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div class="space-y-1">
              <p class="font-semibold">{{ b.event.title }}</p>
              <p class="text-sm text-slate-600">
                <time [attr.datetime]="b.event.startsAt">{{
                  b.event.startsAt | date: 'medium' : undefined : language.current()
                }}</time>
                · {{ b.event.venueName }}
              </p>
              <p class="text-sm text-slate-600">
                {{ t('bookings.list.seats', { count: b.seats.length }) }} ·
                {{ b.total | money: b.currency : language.current() }}
              </p>
            </div>
            <div class="flex items-center gap-3">
              <es-booking-status-badge [status]="b.status" />
              <a
                [routerLink]="['/bookings', b.id]"
                class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                >{{ t('bookings.list.view') }}</a
              >
            </div>
          </li>
        }
      </ul>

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
export class MyBookingsPage {
  protected readonly store = inject(MyBookingsStore);
  protected readonly language = inject(LanguageService);
  protected readonly statuses = BOOKING_STATUSES;

  constructor() {
    this.store.load(null);
  }

  protected chip(active: boolean): string {
    return active
      ? 'border-indigo-600 bg-indigo-600 text-white'
      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50';
  }
}
