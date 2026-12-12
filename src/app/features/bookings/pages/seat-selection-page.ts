import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { PriceAdjustments } from '../../pricing/components/price-adjustments';
import { BestSeatsFinder } from '../components/best-seats-finder';
import { SeatPicker } from '../components/seat-picker';
import { SeatSelectionStore } from '../data-access/seat-selection.store';

@Component({
  selector: 'es-seat-selection-page',
  imports: [
    TranslocoDirective,
    RouterLink,
    DatePipe,
    MoneyPipe,
    SeatPicker,
    BestSeatsFinder,
    PriceAdjustments,
  ],
  providers: [SeatSelectionStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="space-y-6">
      <a
        [routerLink]="['/events', id()]"
        class="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"
      >
        <span aria-hidden="true" class="inline-block rtl:rotate-180">←</span>
        {{ t('bookings.picker.back') }}
      </a>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('bookings.picker.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p
          class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700"
          role="alert"
          data-testid="picker-error"
        >
          {{ t(key) }}
        </p>
      }

      @if (store.details(); as d) {
        <header>
          <h1 class="text-2xl font-bold tracking-tight">{{ t('bookings.picker.title') }}</h1>
          <p class="text-slate-600" data-testid="picker-event">
            {{ d.event.title }} ·
            {{ d.event.startsAt | date: 'medium' : undefined : language.current() }} ·
            {{ d.venue.name }}
          </p>
        </header>

        @if (!store.isOnSale()) {
          <p
            class="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800"
            role="status"
            data-testid="not-on-sale"
          >
            {{ t('bookings.picker.notOnSale') }}
          </p>
        }

        <es-best-seats-finder
          [eventId]="d.event.id"
          [categories]="store.categories()"
          [disabled]="!store.isOnSale()"
          (apply)="store.selectSeats($event)"
        />

        <div class="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <es-seat-picker
              [sections]="d.venue.sections"
              [layoutType]="d.venue.layoutType"
              [venueName]="d.venue.name"
              [states]="store.states()"
              (seatToggle)="store.toggle($event)"
            />
            <div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                class="font-medium text-indigo-700 hover:underline"
                (click)="store.refresh()"
              >
                {{ t('bookings.picker.refresh') }}
              </button>
              <span
                class="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium"
                [class]="
                  store.isLive() ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                "
                role="status"
                data-testid="live-status"
              >
                <span
                  aria-hidden="true"
                  class="size-2 rounded-full"
                  [class]="store.isLive() ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'"
                ></span>
                {{ store.isLive() ? t('bookings.picker.live') : t('bookings.picker.notLive') }}
              </span>
            </div>
          </div>

          <aside
            class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-4 lg:self-start"
            [attr.aria-label]="t('bookings.picker.yourSeats')"
          >
            <h2 class="text-lg font-semibold">{{ t('bookings.picker.yourSeats') }}</h2>
            <p class="text-sm text-slate-600" aria-live="polite" data-testid="selection-count">
              @if (store.selectedSeats().length === 0) {
                {{ t('bookings.picker.none', { max: store.maxSeats }) }}
              } @else {
                {{
                  t('bookings.picker.count', {
                    count: store.selectedSeats().length,
                    max: store.maxSeats,
                  })
                }}
              }
            </p>

            @if (store.limitReached()) {
              <p class="text-sm text-amber-700" role="status" data-testid="limit">
                {{ t('bookings.picker.limit', { max: store.maxSeats }) }}
              </p>
            }
            @if (store.takenSeats().length) {
              <p class="text-sm text-rose-700" role="alert" data-testid="taken">
                {{ t('bookings.picker.taken', { seats: store.takenSeats().join(', ') }) }}
              </p>
            }

            <ul class="divide-y divide-slate-100" data-testid="selected-seats">
              @for (s of store.selectedSeats(); track s.seat.id) {
                @let name =
                  t('bookings.seatName', {
                    section: t('venues.sections.' + s.sectionKind, { index: s.sectionIndex }),
                    row: s.row,
                    number: s.seat.number,
                  });
                <li class="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span class="block font-medium">{{ name }}</span>
                    <span class="text-slate-500">{{
                      t('venues.seatCategories.' + s.seat.category)
                    }}</span>
                  </span>
                  <span class="flex items-center gap-2">
                    @if (s.price !== s.basePrice) {
                      <s class="text-xs text-slate-400">
                        <span class="sr-only">{{ t('pricing.wasPrice') }}</span>
                        {{ s.basePrice | money: store.currency() : language.current() }}
                      </s>
                    }
                    <span class="font-semibold">{{
                      s.price | money: store.currency() : language.current()
                    }}</span>
                    <button
                      type="button"
                      class="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-rose-700"
                      [attr.aria-label]="t('bookings.picker.remove', { seat: name })"
                      (click)="store.remove(s.seat.id)"
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </span>
                </li>
              }
            </ul>

            @if (store.selectedSeats().length && store.total() !== store.baseTotal()) {
              @let difference = store.total() - store.baseTotal();
              <dl class="space-y-1 border-t border-slate-200 pt-3 text-sm" data-testid="breakdown">
                <div class="flex justify-between">
                  <dt class="text-slate-600">{{ t('pricing.base') }}</dt>
                  <dd>{{ store.baseTotal() | money: store.currency() : language.current() }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-slate-600">
                    {{ difference < 0 ? t('pricing.savings') : t('pricing.surcharge') }}
                  </dt>
                  <dd [class]="difference < 0 ? 'text-emerald-700' : 'text-amber-700'">
                    {{
                      (difference < 0 ? -difference : difference)
                        | money: store.currency() : language.current()
                    }}
                  </dd>
                </div>
                <es-price-adjustments [adjustments]="store.selectedSeats()[0]!.adjustments" />
              </dl>
            }

            <div class="flex items-center justify-between border-t border-slate-200 pt-3">
              <span class="font-medium">{{ t('bookings.picker.total') }}</span>
              <span class="text-lg font-bold" data-testid="total">{{
                store.total() | money: store.currency() : language.current()
              }}</span>
            </div>

            @if (store.activeHoldId(); as holdId) {
              <div
                class="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm"
                role="status"
              >
                <p class="text-indigo-900">{{ t('bookings.picker.activeHold') }}</p>
                <a
                  [routerLink]="['/bookings', holdId]"
                  class="mt-1 inline-block font-semibold text-indigo-700 hover:underline"
                  data-testid="continue-hold"
                  >{{ t('bookings.picker.continue') }}</a
                >
              </div>
            }

            <button
              type="button"
              class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="!store.canHold()"
              data-testid="hold"
              (click)="store.hold()"
            >
              {{ store.holding() ? t('bookings.picker.holding') : t('bookings.picker.hold') }}
            </button>
            <p class="text-xs text-slate-500">{{ t('bookings.picker.holdNote') }}</p>
            @if (store.selectedSeats().length) {
              <button
                type="button"
                class="text-sm font-medium text-slate-600 hover:underline"
                (click)="store.clear()"
              >
                {{ t('bookings.picker.clear') }}
              </button>
            }
          </aside>
        </div>
      }
    </section>
  `,
})
export class SeatSelectionPage {
  /** Event id route param, bound by the router. */
  readonly id = input.required<string>();

  protected readonly store = inject(SeatSelectionStore);
  protected readonly language = inject(LanguageService);

  constructor() {
    effect(() => this.store.load(this.id()));
  }
}
