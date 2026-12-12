import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { TicketStatusBadge } from '../components/ticket-status-badge';
import { TicketStore } from '../data-access/ticket.store';

@Component({
  selector: 'es-ticket-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, TicketStatusBadge],
  providers: [TicketStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-md space-y-6">
      <a
        routerLink="/tickets"
        class="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"
      >
        <span aria-hidden="true" class="inline-block rtl:rotate-180">←</span>
        {{ t('tickets.detail.back') }}
      </a>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('tickets.detail.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          {{ t(key) }}
        </p>
      }

      @if (store.ticket(); as ticket) {
        <article
          class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md"
          data-testid="ticket"
        >
          <header class="space-y-1 bg-indigo-700 px-6 py-5 text-white">
            <p class="text-xs uppercase tracking-widest text-indigo-200">
              {{ t('tickets.detail.admitOne') }}
            </p>
            <h1 class="text-xl font-bold">{{ ticket.event.title }}</h1>
            <p class="text-sm text-indigo-100">
              <time [attr.datetime]="ticket.event.startsAt">{{
                ticket.event.startsAt | date: 'full' : undefined : language.current()
              }}</time>
            </p>
            <p class="text-sm text-indigo-100">
              {{ ticket.event.venueName }}, {{ ticket.event.city }}
            </p>
          </header>

          <div class="flex flex-col items-center gap-4 px-6 py-6">
            <div class="relative">
              <img
                [src]="ticket.qrDataUrl"
                [alt]="t('tickets.detail.qrAlt', { title: ticket.event.title })"
                width="256"
                height="256"
                class="size-64 rounded-xl border border-slate-200"
                [class.opacity-20]="!store.isUsable()"
                data-testid="qr"
              />
              @if (!store.isUsable()) {
                <p
                  class="absolute inset-0 grid place-items-center text-center text-lg font-bold text-slate-800"
                  data-testid="qr-overlay"
                >
                  {{ t('tickets.status.' + ticket.status) }}
                </p>
              }
            </div>
            <es-ticket-status-badge [status]="ticket.status" />
            @if (store.isUsable()) {
              <p class="text-center text-sm text-slate-600">{{ t('tickets.detail.showAtDoor') }}</p>
            }
            @if (ticket.checkedInAt) {
              <p class="text-sm text-slate-600" data-testid="checked-in-at">
                {{
                  t('tickets.detail.checkedInAt', {
                    time: (ticket.checkedInAt | date: 'shortTime' : undefined : language.current()),
                  })
                }}
              </p>
            }
          </div>

          <dl
            class="grid grid-cols-2 gap-4 border-t border-dashed border-slate-300 px-6 py-5 text-sm"
          >
            <div>
              <dt class="text-slate-500">{{ t('tickets.detail.seat') }}</dt>
              <dd class="font-medium" data-testid="seat">
                {{
                  t('bookings.seatName', {
                    section: t('venues.sections.' + ticket.seat.sectionKind, {
                      index: ticket.seat.sectionIndex,
                    }),
                    row: ticket.seat.row,
                    number: ticket.seat.number,
                  })
                }}
              </dd>
            </div>
            <div>
              <dt class="text-slate-500">{{ t('tickets.detail.seatType') }}</dt>
              <dd class="font-medium">{{ t('venues.seatCategories.' + ticket.seat.category) }}</dd>
            </div>
            <div class="col-span-2">
              <dt class="text-slate-500">{{ t('tickets.detail.code') }}</dt>
              <dd class="font-mono text-lg tracking-widest" dir="ltr" data-testid="short-code">
                {{ ticket.shortCode }}
              </dd>
            </div>
          </dl>
          <footer class="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
            <a [routerLink]="['/bookings', ticket.bookingId]" class="hover:underline">{{
              t('tickets.detail.booking')
            }}</a>
          </footer>
        </article>
      }
    </section>
  `,
})
export class TicketPage {
  /** Ticket id route param, bound by the router. */
  readonly id = input.required<string>();

  protected readonly store = inject(TicketStore);
  protected readonly language = inject(LanguageService);

  constructor() {
    effect(() => this.store.load(this.id()));
  }
}
