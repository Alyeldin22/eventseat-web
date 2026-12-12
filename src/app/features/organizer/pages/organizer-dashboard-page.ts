import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, type OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { CONFIRM } from '../../../core/ui/confirm';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import {
  EVENT_STATUSES,
  type EventStatus,
  type EventSummary,
} from '../../events/data-access/event.models';
import { OrganizerEventsStore } from '../data-access/organizer-events.store';

const STATUS_BADGE: Record<EventStatus, string> = {
  DRAFT: 'bg-amber-100 text-amber-800',
  PUBLISHED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-700',
};

@Component({
  selector: 'es-organizer-dashboard-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, Pagination],
  providers: [OrganizerEventsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="space-y-6">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">{{ t('organizer.title') }}</h1>
          <p class="mt-1 text-slate-600">{{ t('organizer.subtitle') }}</p>
        </div>
        <div class="flex gap-2">
          <a
            routerLink="/organizer/venues/new"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >{{ t('organizer.newVenue') }}</a
          >
          <a
            routerLink="/organizer/events/new"
            class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            data-testid="new-event"
            >{{ t('organizer.newEvent') }}</a
          >
        </div>
      </header>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-xl font-semibold">{{ t('organizer.myEvents') }}</h2>
        <div
          role="group"
          [attr.aria-label]="t('organizer.table.status')"
          class="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm"
        >
          <button
            type="button"
            class="rounded-md px-3 py-1 font-medium aria-pressed:bg-white aria-pressed:shadow-sm"
            [attr.aria-pressed]="store.filter() === null"
            (click)="store.load(null)"
          >
            {{ t('organizer.all') }}
          </button>
          @for (status of statuses; track status) {
            <button
              type="button"
              class="rounded-md px-3 py-1 font-medium aria-pressed:bg-white aria-pressed:shadow-sm"
              [attr.aria-pressed]="store.filter() === status"
              [attr.data-testid]="'filter-' + status"
              (click)="store.load(status)"
            >
              {{ t('events.status.' + status) }}
            </button>
          }
        </div>
      </div>

      <div aria-live="polite">
        @if (store.noticeKey(); as key) {
          <p
            class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            data-testid="notice"
          >
            {{ t(key) }}
          </p>
        }
      </div>
      @if (store.errorKey(); as key) {
        <p
          class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          {{ t(key) }}
        </p>
      }

      @if (store.isEmpty()) {
        <p
          class="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600"
          data-testid="empty"
        >
          {{ t('organizer.empty') }}
        </p>
      } @else {
        <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table class="w-full text-sm" [attr.aria-busy]="store.isLoading()">
            <thead class="bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" class="px-4 py-3 text-start font-medium">
                  {{ t('organizer.table.event') }}
                </th>
                <th scope="col" class="px-4 py-3 text-start font-medium">
                  {{ t('organizer.table.date') }}
                </th>
                <th scope="col" class="px-4 py-3 text-start font-medium">
                  {{ t('organizer.table.venue') }}
                </th>
                <th scope="col" class="px-4 py-3 text-start font-medium">
                  {{ t('organizer.table.status') }}
                </th>
                <th scope="col" class="px-4 py-3 text-end font-medium">
                  {{ t('organizer.table.actions') }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (event of store.events(); track event.id) {
                <tr [attr.data-testid]="'row-' + event.id">
                  <th scope="row" class="px-4 py-3 text-start font-medium">
                    <a
                      [routerLink]="['/events', event.id]"
                      class="hover:text-indigo-700 hover:underline"
                      >{{ event.title }}</a
                    >
                  </th>
                  <td class="px-4 py-3 whitespace-nowrap">
                    {{ event.startsAt | date: 'medium' : undefined : language.current() }}
                  </td>
                  <td class="px-4 py-3">{{ event.venue.name }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [class]="badge[event.status]"
                    >
                      {{ t('events.status.' + event.status) }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex justify-end gap-2 whitespace-nowrap">
                      @if (event.status !== 'CANCELLED') {
                        <a
                          [routerLink]="['/organizer/events', event.id, 'edit']"
                          class="rounded-md border border-slate-300 px-2.5 py-1 font-medium hover:bg-slate-50"
                          >{{ t('organizer.actions.edit') }}</a
                        >
                      }
                      @if (event.status === 'DRAFT') {
                        <button
                          type="button"
                          class="rounded-md bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                          [disabled]="store.busyId() === event.id"
                          [attr.data-testid]="'publish-' + event.id"
                          (click)="store.publish(event.id)"
                        >
                          {{ t('organizer.actions.publish') }}
                        </button>
                        <button
                          type="button"
                          class="rounded-md px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          [disabled]="store.busyId() === event.id"
                          [attr.data-testid]="'delete-' + event.id"
                          (click)="remove(event)"
                        >
                          {{ t('organizer.actions.delete') }}
                        </button>
                      }
                      @if (event.status === 'PUBLISHED') {
                        <a
                          [routerLink]="['/organizer/events', event.id, 'check-in']"
                          class="rounded-md bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-700"
                          [attr.data-testid]="'check-in-' + event.id"
                          >{{ t('organizer.actions.checkIn') }}</a
                        >
                        <button
                          type="button"
                          class="rounded-md px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          [disabled]="store.busyId() === event.id"
                          [attr.data-testid]="'cancel-' + event.id"
                          (click)="cancel(event)"
                        >
                          {{ t('organizer.actions.cancel') }}
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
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
export class OrganizerDashboardPage implements OnInit {
  protected readonly store = inject(OrganizerEventsStore);
  protected readonly language = inject(LanguageService);
  private readonly confirm = inject(CONFIRM);
  private readonly transloco = inject(TranslocoService);

  protected readonly statuses = EVENT_STATUSES;
  protected readonly badge = STATUS_BADGE;

  ngOnInit(): void {
    this.store.load(null);
  }

  protected cancel(event: EventSummary): void {
    if (
      this.confirm(this.transloco.translate('organizer.confirm.cancel', { title: event.title }))
    ) {
      this.store.cancel(event.id);
    }
  }

  protected remove(event: EventSummary): void {
    if (
      this.confirm(this.transloco.translate('organizer.confirm.delete', { title: event.title }))
    ) {
      this.store.remove(event.id);
    }
  }
}
