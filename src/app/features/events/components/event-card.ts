import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { type EventSummary } from '../data-access/event.models';
import { categoryAccent } from './category-accent';

@Component({
  selector: 'es-event-card',
  imports: [RouterLink, TranslocoDirective, DatePipe, MoneyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = event();
    <article
      *transloco="let t"
      class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md focus-within:ring-2 focus-within:ring-indigo-300"
    >
      <div class="relative aspect-[16/9]" [class]="accent()">
        @if (e.imageUrl) {
          <img [src]="e.imageUrl" alt="" class="size-full object-cover" loading="lazy" />
        }
        <span
          class="absolute start-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-slate-800"
          >{{ t('events.categories.' + e.category) }}</span
        >
        @if (e.status !== 'PUBLISHED') {
          <span
            class="absolute end-3 top-3 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white"
            data-testid="status-badge"
            >{{ t('events.status.' + e.status) }}</span
          >
        }
      </div>
      <div class="flex flex-1 flex-col gap-1 p-4">
        <p class="text-sm font-medium text-indigo-700">
          <time [attr.datetime]="e.startsAt">{{
            e.startsAt | date: 'EEE d MMM y, h:mm a' : undefined : language.current()
          }}</time>
        </p>
        <h3 class="text-lg font-semibold leading-snug">
          <a
            [routerLink]="['/events', e.id]"
            class="after:absolute after:inset-0 focus:outline-none"
          >
            {{ e.title }}
          </a>
        </h3>
        <p class="text-sm text-slate-600">{{ e.venue.name }} · {{ e.venue.city }}</p>
        <p class="mt-auto pt-3 text-sm font-semibold text-slate-900" data-testid="price-from">
          {{
            t('events.card.from', {
              price: e.priceFrom | money: e.pricing.currency : language.current(),
            })
          }}
        </p>
      </div>
    </article>
  `,
})
export class EventCard {
  readonly event = input.required<EventSummary>();
  protected readonly language = inject(LanguageService);

  protected accent(): string {
    return categoryAccent(this.event().category);
  }
}
