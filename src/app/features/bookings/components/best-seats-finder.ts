import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatShare } from '../../../shared/format/percent';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { type SeatCategory } from '../../venues/data-access/venue.models';
import { blockPlace, scoreReasons } from '../data-access/best-seats';
import { BestSeatsStore } from '../data-access/best-seats.store';

/**
 * "Find the best seats for N people": asks the API for the best blocks of
 * adjacent seats and lets the buyer put one on the map with a single click.
 */
@Component({
  selector: 'es-best-seats-finder',
  imports: [TranslocoDirective, MoneyPipe],
  providers: [BestSeatsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      *transloco="let t"
      class="space-y-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4"
      aria-labelledby="best-seats-title"
    >
      <div>
        <h2 id="best-seats-title" class="text-lg font-semibold">
          {{ t('bookings.bestSeats.title') }}
        </h2>
        <p class="text-sm text-slate-600">{{ t('bookings.bestSeats.hint') }}</p>
      </div>

      <form class="flex flex-wrap items-end gap-3" (submit)="$event.preventDefault(); find()">
        <div>
          <label for="best-quantity" class="block text-sm font-medium">{{
            t('bookings.bestSeats.quantity')
          }}</label>
          <div class="mt-1 flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              class="px-3 py-1.5 text-lg disabled:opacity-40"
              [attr.aria-label]="t('bookings.bestSeats.decrease')"
              [disabled]="store.quantity() <= 1"
              data-testid="quantity-down"
              (click)="store.step(-1)"
            >
              −
            </button>
            <input
              id="best-quantity"
              type="number"
              inputmode="numeric"
              class="w-14 border-x border-slate-200 py-1.5 text-center"
              min="1"
              [max]="store.maxQuantity"
              [value]="store.quantity()"
              data-testid="quantity"
              (change)="store.setQuantity(+$any($event.target).value)"
            />
            <button
              type="button"
              class="px-3 py-1.5 text-lg disabled:opacity-40"
              [attr.aria-label]="t('bookings.bestSeats.increase')"
              [disabled]="store.quantity() >= store.maxQuantity"
              data-testid="quantity-up"
              (click)="store.step(1)"
            >
              +
            </button>
          </div>
        </div>

        @if (categories().length > 1) {
          <div>
            <label for="best-category" class="block text-sm font-medium">{{
              t('bookings.bestSeats.category')
            }}</label>
            <select
              id="best-category"
              class="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2"
              data-testid="category"
              (change)="store.setCategory($any($event.target).value || null)"
            >
              <option value="">{{ t('bookings.bestSeats.anyCategory') }}</option>
              @for (c of categories(); track c) {
                <option [value]="c" [selected]="store.category() === c">
                  {{ t('venues.seatCategories.' + c) }}
                </option>
              }
            </select>
          </div>
        }

        <button
          type="submit"
          class="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="disabled() || store.isLoading()"
          data-testid="find"
        >
          {{ store.isLoading() ? t('bookings.bestSeats.finding') : t('bookings.bestSeats.find') }}
        </button>
      </form>

      <div aria-live="polite">
        @if (store.errorKey(); as key) {
          <p class="text-sm text-rose-700" role="alert">{{ t(key) }}</p>
        }
        @if (store.hasSearched()) {
          @if (store.suggestions().length === 0) {
            <p class="text-sm text-slate-700" data-testid="no-suggestions">
              {{ t('bookings.bestSeats.none', { count: store.resultQuantity() }) }}
            </p>
          } @else {
            <p class="sr-only">
              {{ t('bookings.bestSeats.results', { count: store.suggestions().length }) }}
            </p>
            <ol class="grid gap-3 sm:grid-cols-3" data-testid="suggestions">
              @for (s of store.suggestions(); track $index; let i = $index) {
                @let place = blockPlace(s);
                @let applied = store.applied() === i;
                <li
                  class="flex flex-col gap-2 rounded-xl border bg-white p-3 text-sm"
                  [class.border-indigo-500]="applied"
                  [class.border-slate-200]="!applied"
                >
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="font-semibold">{{
                      t('bookings.bestSeats.option', { index: i + 1 })
                    }}</span>
                    <span class="text-xs text-slate-500">{{
                      t('bookings.bestSeats.score', { percent: share(s.score) })
                    }}</span>
                  </div>
                  @if (place) {
                    <p>
                      {{
                        t('bookings.bestSeats.seatsInRow', {
                          section: t('venues.sections.' + place.sectionKind, {
                            index: place.sectionIndex,
                          }),
                          row: place.row,
                          from: place.from,
                          to: place.to,
                        })
                      }}
                    </p>
                  }
                  <ul class="flex flex-wrap gap-1">
                    @for (r of reasons(s.breakdown); track r) {
                      <li
                        class="rounded-full px-2 py-0.5 text-xs"
                        [class]="
                          r === 'orphans'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-800'
                        "
                      >
                        {{ t('bookings.bestSeats.why.' + r) }}
                      </li>
                    }
                  </ul>
                  <p class="mt-auto text-base font-bold">
                    {{ s.total | money: store.currency() : language.current() }}
                  </p>
                  <button
                    type="button"
                    class="rounded-lg border border-indigo-600 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-50 aria-pressed:bg-indigo-600 aria-pressed:text-white"
                    [attr.aria-pressed]="applied"
                    [attr.data-testid]="'apply-' + i"
                    (click)="choose(i)"
                  >
                    {{
                      applied ? t('bookings.bestSeats.selected') : t('bookings.bestSeats.select')
                    }}
                  </button>
                </li>
              }
            </ol>
          }
        }
      </div>
    </section>
  `,
})
export class BestSeatsFinder {
  readonly eventId = input.required<string>();
  /** Seat types that exist in the venue. */
  readonly categories = input<readonly SeatCategory[]>([]);
  readonly disabled = input(false);
  /** Seat ids of the suggestion the buyer chose. */
  readonly apply = output<string[]>();

  protected readonly store = inject(BestSeatsStore);
  protected readonly language = inject(LanguageService);
  protected readonly blockPlace = blockPlace;
  protected readonly reasons = scoreReasons;

  protected share(value: number): string {
    return formatShare(Math.max(0, value), this.language.current());
  }

  protected find(): void {
    if (!this.disabled()) this.store.search(this.eventId());
  }

  protected choose(index: number): void {
    const seatIds = this.store.apply(index);
    if (seatIds.length) this.apply.emit(seatIds);
  }
}
