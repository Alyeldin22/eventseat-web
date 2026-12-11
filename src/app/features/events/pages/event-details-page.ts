import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { ServerClock } from '../../../core/time/server-clock';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { PriceAdjustments } from '../../pricing/components/price-adjustments';
import { strategyPhrase } from '../../pricing/data-access/price-breakdown';
import { WaitlistPanel } from '../../waitlist/components/waitlist-panel';
import { SeatMapPreview } from '../../venues/components/seat-map-preview';
import { categoryAccent } from '../components/category-accent';
import { EventDetailsStore } from '../data-access/event-details.store';

@Component({
  selector: 'es-event-details-page',
  imports: [
    TranslocoDirective,
    RouterLink,
    DatePipe,
    MoneyPipe,
    SeatMapPreview,
    PriceAdjustments,
    WaitlistPanel,
  ],
  providers: [EventDetailsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="space-y-6">
      <a
        routerLink="/events"
        class="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"
      >
        <span aria-hidden="true" class="inline-block rtl:rotate-180">←</span>
        {{ t('events.details.back') }}
      </a>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('events.details.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          {{ t(key) }}
        </p>
      }

      @if (store.details(); as d) {
        @let e = d.event;
        @if (e.status === 'CANCELLED') {
          <p
            class="rounded-lg border border-rose-200 bg-rose-50 p-4 font-medium text-rose-700"
            role="status"
            data-testid="cancelled"
          >
            {{ t('events.details.cancelled') }}
          </p>
        } @else if (e.status === 'DRAFT') {
          <p
            class="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800"
            role="status"
          >
            {{ t('events.details.draft') }}
          </p>
        }

        <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="relative aspect-[21/9] max-h-72 w-full" [class]="accent()">
            @if (e.imageUrl) {
              <img [src]="e.imageUrl" alt="" class="size-full object-cover" />
            }
          </div>
          <div class="grid gap-8 p-6 lg:grid-cols-[2fr_1fr]">
            <div class="space-y-4">
              <p class="text-sm font-semibold uppercase tracking-wide text-indigo-700">
                {{ t('events.categories.' + e.category) }}
              </p>
              <h1 class="text-3xl font-bold tracking-tight" data-testid="event-title">
                {{ e.title }}
              </h1>
              <dl class="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt class="text-sm text-slate-500">{{ t('events.details.when') }}</dt>
                  <dd class="font-medium">
                    <time [attr.datetime]="e.startsAt">{{
                      e.startsAt | date: 'fullDate' : undefined : language.current()
                    }}</time>
                    <br />
                    {{ e.startsAt | date: 'shortTime' : undefined : language.current() }} –
                    {{ e.endsAt | date: 'shortTime' : undefined : language.current() }}
                  </dd>
                </div>
                <div>
                  <dt class="text-sm text-slate-500">{{ t('events.details.where') }}</dt>
                  <dd class="font-medium">
                    {{ d.venue.name }}, {{ d.venue.city }}
                    <br />
                    <span class="text-sm font-normal text-slate-600">{{ d.venue.address }}</span>
                  </dd>
                </div>
              </dl>
              @if (e.description) {
                <div>
                  <h2 class="text-lg font-semibold">{{ t('events.details.about') }}</h2>
                  <p class="mt-1 whitespace-pre-line text-slate-700">{{ e.description }}</p>
                </div>
              }
              @if (e.tags.length) {
                <ul class="flex flex-wrap gap-2" [attr.aria-label]="t('events.details.tags')">
                  @for (tag of e.tags; track tag) {
                    <li
                      class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      #{{ tag }}
                    </li>
                  }
                </ul>
              }
              @if (canEdit()) {
                <a
                  [routerLink]="['/organizer/events', e.id, 'edit']"
                  class="inline-block rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                  data-testid="edit-event"
                  >{{ t('events.details.edit') }}</a
                >
              }
            </div>

            <aside>
              <h2 class="text-lg font-semibold">{{ t('events.details.prices') }}</h2>
              <table class="mt-2 w-full text-sm" data-testid="price-table">
                <thead class="text-slate-500">
                  <tr>
                    <th scope="col" class="py-2 text-start font-medium">
                      {{ t('events.details.seatType') }}
                    </th>
                    <th scope="col" class="py-2 text-end font-medium">
                      {{ t('events.details.available') }}
                    </th>
                    <th scope="col" class="py-2 text-end font-medium">
                      {{ t('events.details.price') }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (row of store.priceRows(); track row.category) {
                    <tr>
                      <th scope="row" class="py-2 text-start font-medium">
                        {{ t('venues.seatCategories.' + row.category) }}
                      </th>
                      <td class="py-2 text-end text-slate-600">{{ row.seats }}</td>
                      <td class="py-2 text-end">
                        @if (row.price !== row.basePrice) {
                          <s class="me-1 text-xs text-slate-400" data-testid="base-price">
                            <span class="sr-only">{{ t('pricing.wasPrice') }}</span>
                            {{ row.basePrice | money: e.pricing.currency : language.current() }}
                          </s>
                        }
                        <span class="font-semibold">{{
                          row.price | money: e.pricing.currency : language.current()
                        }}</span>
                        <es-price-adjustments [adjustments]="row.adjustments" />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
              <p class="mt-2 text-sm text-slate-500">
                {{ t('events.details.seats', { count: d.venue.capacity }) }}
              </p>
              @if (strategyNote(); as note) {
                <p
                  class="mt-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900"
                  data-testid="pricing-note"
                >
                  {{ t(note.key, note.params) }}
                </p>
              }
              @if (onSale()) {
                <a
                  [routerLink]="['/events', e.id, 'book']"
                  class="mt-4 block rounded-lg bg-indigo-600 px-4 py-2.5 text-center font-semibold text-white hover:bg-indigo-700"
                  data-testid="book"
                  >{{ t('events.details.book') }}</a
                >
              } @else if (e.status === 'PUBLISHED') {
                <p class="mt-4 text-sm text-slate-600" data-testid="not-on-sale">
                  {{ t('events.details.notOnSale') }}
                </p>
              }
            </aside>
          </div>
        </article>

        @if (onSale()) {
          <es-waitlist-panel [eventId]="e.id" />
        }

        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 class="text-lg font-semibold">{{ t('events.details.seatMap') }}</h2>
          <p class="mb-4 text-sm text-slate-600">{{ t('events.details.seatMapHint') }}</p>
          <es-seat-map-preview
            [sections]="d.venue.sections"
            [layoutType]="d.venue.layoutType"
            [venueName]="d.venue.name"
          />
        </section>
      }
    </section>
  `,
})
export class EventDetailsPage {
  /** Route param, bound by the router. */
  readonly id = input.required<string>();

  protected readonly store = inject(EventDetailsStore);
  protected readonly language = inject(LanguageService);
  private readonly auth = inject(AuthStore);
  private readonly clock = inject(ServerClock);

  /** Published events can be booked until they start. */
  protected readonly onSale = computed(() => {
    const event = this.store.event();
    return !!event && event.status === 'PUBLISHED' && Date.parse(event.startsAt) > this.clock.now();
  });

  /** One sentence about dynamic pricing; nothing for fixed prices. */
  protected readonly strategyNote = computed(() => {
    const event = this.store.event();
    return event ? strategyPhrase(event.pricing.strategy) : null;
  });

  protected readonly canEdit = computed(() => {
    const event = this.store.event();
    const user = this.auth.user();
    if (!event || !user || event.status === 'CANCELLED') return false;
    return user.role === 'ADMIN' || user.id === event.organizerId;
  });

  protected readonly accent = computed(() => {
    const event = this.store.event();
    return event ? categoryAccent(event.category) : '';
  });

  constructor() {
    effect(() => this.store.load(this.id()));
  }
}
