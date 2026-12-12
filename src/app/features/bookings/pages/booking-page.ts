import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { CONFIRM } from '../../../core/ui/confirm';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { BookingStatusBadge } from '../components/booking-status-badge';
import { HoldTimer } from '../components/hold-timer';
import { BookingStore } from '../data-access/booking.store';

/** Checkout while the seats are held; the booking's receipt afterwards. */
@Component({
  selector: 'es-booking-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, MoneyPipe, HoldTimer, BookingStatusBadge],
  providers: [BookingStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-3xl space-y-6">
      <a
        routerLink="/bookings"
        class="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"
      >
        <span aria-hidden="true" class="inline-block rtl:rotate-180">←</span>
        {{ t('bookings.list.title') }}
      </a>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('bookings.checkout.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p
          class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700"
          role="alert"
          data-testid="booking-error"
        >
          {{ t(key) }}
        </p>
      }

      @if (store.booking(); as b) {
        <header class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight">
              {{ store.isHeld() ? t('bookings.checkout.title') : b.event.title }}
            </h1>
            <p class="text-sm text-slate-500">
              {{ t('bookings.checkout.reference') }}:
              <span class="font-mono" data-testid="reference">{{ b.id }}</span>
            </p>
          </div>
          <es-booking-status-badge [status]="b.status" />
        </header>

        @if (store.isHeld()) {
          <es-hold-timer [expiresAt]="b.expiresAt" (expired)="store.reload()" />
        }

        <div role="status" aria-live="polite">
          @switch (b.status) {
            @case ('CONFIRMED') {
              <div
                class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
                data-testid="confirmed"
              >
                <p>{{ t('bookings.checkout.confirmed') }}</p>
                <a
                  routerLink="/tickets"
                  [queryParams]="{ event: b.event.id }"
                  class="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-800"
                  data-testid="view-tickets"
                  >{{ t('bookings.checkout.viewTickets') }}</a
                >
              </div>
            }
            @case ('CANCELLED') {
              <p class="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700">
                {{ t('bookings.checkout.cancelled') }}
              </p>
            }
            @case ('EXPIRED') {
              <div
                class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800"
                data-testid="expired"
              >
                <p>{{ t('bookings.checkout.expired') }}</p>
                <a
                  [routerLink]="['/events', b.event.id, 'book']"
                  class="mt-2 inline-block font-semibold underline"
                  >{{ t('bookings.checkout.chooseAgain') }}</a
                >
              </div>
            }
          }
        </div>

        <article class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p class="text-sm text-slate-500">{{ t('bookings.checkout.event') }}</p>
            <a
              [routerLink]="['/events', b.event.id]"
              class="text-lg font-semibold hover:underline"
              >{{ b.event.title }}</a
            >
            <p class="text-slate-600">
              <time [attr.datetime]="b.event.startsAt">{{
                b.event.startsAt | date: 'full' : undefined : language.current()
              }}</time>
              · {{ b.event.venueName }}, {{ b.event.city }}
            </p>
          </div>

          <table class="w-full text-sm" data-testid="booking-seats">
            <caption class="sr-only">
              {{
                t('bookings.checkout.seats')
              }}
            </caption>
            <thead class="text-slate-500">
              <tr>
                <th scope="col" class="py-2 text-start font-medium">
                  {{ t('bookings.checkout.seats') }}
                </th>
                <th scope="col" class="py-2 text-start font-medium">
                  {{ t('bookings.checkout.seatType') }}
                </th>
                <th scope="col" class="py-2 text-end font-medium">
                  {{ t('bookings.checkout.price') }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (seat of b.seats; track seat.seatId) {
                <tr>
                  <th scope="row" class="py-2 text-start font-medium">
                    {{
                      t('bookings.seatName', {
                        section: t('venues.sections.' + seat.sectionKind, {
                          index: seat.sectionIndex,
                        }),
                        row: seat.row,
                        number: seat.number,
                      })
                    }}
                  </th>
                  <td class="py-2 text-slate-600">
                    {{ t('venues.seatCategories.' + seat.category) }}
                  </td>
                  <td class="py-2 text-end">
                    @if (seat.basePrice !== seat.price) {
                      <s class="me-1 text-xs text-slate-400" data-testid="seat-base-price">
                        <span class="sr-only">{{ t('bookings.checkout.basePrice') }}</span>
                        {{ seat.basePrice | money: b.currency : language.current() }}
                      </s>
                    }
                    {{ seat.price | money: b.currency : language.current() }}
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr class="border-t border-slate-200">
                <th scope="row" colspan="2" class="pt-3 text-start font-semibold">
                  {{ t('bookings.checkout.total') }}
                </th>
                <td class="pt-3 text-end text-lg font-bold" data-testid="booking-total">
                  {{ b.total | money: b.currency : language.current() }}
                </td>
              </tr>
            </tfoot>
          </table>

          @if (store.isHeld()) {
            <p class="text-xs text-slate-500">{{ t('bookings.checkout.paymentNote') }}</p>
          }

          <div class="flex flex-wrap gap-3">
            @if (b.actions.includes('confirm')) {
              <button
                type="button"
                class="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="!store.canConfirm()"
                data-testid="confirm"
                (click)="store.confirm()"
              >
                {{
                  store.busy() === 'confirm'
                    ? t('bookings.checkout.confirming')
                    : t('bookings.checkout.confirm')
                }}
              </button>
            }
            @if (b.actions.includes('cancel')) {
              <button
                type="button"
                class="rounded-lg border border-slate-300 px-5 py-2.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="!store.canCancel()"
                data-testid="cancel"
                (click)="cancel()"
              >
                {{
                  store.isHeld() ? t('bookings.checkout.release') : t('bookings.checkout.cancel')
                }}
              </button>
            }
          </div>
        </article>
      }
    </section>
  `,
})
export class BookingPage {
  /** Booking id route param, bound by the router. */
  readonly id = input.required<string>();

  protected readonly store = inject(BookingStore);
  protected readonly language = inject(LanguageService);
  private readonly confirmDialog = inject(CONFIRM);
  private readonly transloco = inject(TranslocoService);

  constructor() {
    effect(() => this.store.load(this.id()));
  }

  protected cancel(): void {
    const key = this.store.isHeld()
      ? 'bookings.checkout.confirmRelease'
      : 'bookings.checkout.confirmCancel';
    if (this.confirmDialog(this.transloco.translate(key))) this.store.cancel();
  }
}
