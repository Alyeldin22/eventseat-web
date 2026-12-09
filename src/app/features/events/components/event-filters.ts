import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, map, merge } from 'rxjs';
import {
  EVENT_CATEGORIES,
  EVENT_SORTS,
  type EventCategory,
  type EventListQuery,
  type EventSort,
} from '../data-access/event.models';

export const SORT_LABEL_KEYS: Record<EventSort, string> = {
  date: 'events.sort.date',
  '-date': 'events.sort.dateDesc',
  price: 'events.sort.price',
  '-price': 'events.sort.priceDesc',
  newest: 'events.sort.newest',
};

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Search box, city, category chips and sort. Emits partial query changes; the
 * page turns them into URL params. Text inputs are debounced so typing does
 * not fire a request per keystroke.
 */
@Component({
  selector: 'es-event-filters',
  imports: [ReactiveFormsModule, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
      <div class="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <label for="event-search" class="block text-sm font-medium text-slate-700">{{
            t('events.list.search')
          }}</label>
          <input
            id="event-search"
            type="search"
            [formControl]="search"
            [placeholder]="t('events.list.searchPlaceholder')"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
        </div>
        <div>
          <label for="event-city" class="block text-sm font-medium text-slate-700">{{
            t('events.list.city')
          }}</label>
          <input
            id="event-city"
            type="text"
            [formControl]="city"
            [placeholder]="t('events.list.cityPlaceholder')"
            class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
        </div>
        <div>
          <label for="event-sort" class="block text-sm font-medium text-slate-700">{{
            t('events.list.sort')
          }}</label>
          <select
            id="event-sort"
            [formControl]="sort"
            class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          >
            @for (option of sorts; track option) {
              <option [value]="option">{{ t(sortLabels[option]) }}</option>
            }
          </select>
        </div>
      </div>

      <fieldset>
        <legend class="text-sm font-medium text-slate-700">
          {{ t('events.list.categories') }}
        </legend>
        <div class="mt-2 flex flex-wrap gap-2">
          @for (category of categories; track category) {
            <button
              type="button"
              class="rounded-full border px-3 py-1 text-sm font-medium transition aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white border-slate-300 text-slate-700 hover:border-indigo-400"
              [attr.aria-pressed]="isSelected(category)"
              [attr.data-testid]="'category-' + category"
              (click)="toggle(category)"
            >
              {{ t('events.categories.' + category) }}
            </button>
          }
          @if (hasFilters()) {
            <button
              type="button"
              class="px-2 py-1 text-sm font-medium text-indigo-700 hover:underline"
              data-testid="clear-filters"
              (click)="clear()"
            >
              {{ t('events.list.clear') }}
            </button>
          }
        </div>
      </fieldset>
    </div>
  `,
})
export class EventFilters {
  readonly query = input.required<EventListQuery>();
  readonly queryChange = output<Partial<EventListQuery>>();

  protected readonly categories = EVENT_CATEGORIES;
  protected readonly sorts = EVENT_SORTS;
  protected readonly sortLabels = SORT_LABEL_KEYS;

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly city = new FormControl('', { nonNullable: true });
  protected readonly sort = new FormControl<EventSort>('date', { nonNullable: true });

  constructor() {
    // Keep the controls in sync when the URL changes (back button, links).
    effect(() => {
      const query = this.query();
      this.search.setValue(query.q ?? '', { emitEvent: false });
      this.city.setValue(query.city ?? '', { emitEvent: false });
      this.sort.setValue(query.sort ?? 'date', { emitEvent: false });
    });

    const text$ = merge(
      this.search.valueChanges.pipe(map((q) => ({ q: q.trim() }))),
      this.city.valueChanges.pipe(map((city) => ({ city: city.trim() }))),
    ).pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    );

    merge(text$, this.sort.valueChanges.pipe(map((sort) => ({ sort }))))
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((change) => this.queryChange.emit(change));
  }

  protected isSelected(category: EventCategory): boolean {
    return this.query().categories?.includes(category) ?? false;
  }

  protected hasFilters(): boolean {
    const { q, city, categories } = this.query();
    return Boolean(q || city || categories?.length);
  }

  protected toggle(category: EventCategory): void {
    const current = this.query().categories ?? [];
    const categories = current.includes(category)
      ? current.filter((c) => c !== category)
      : [...current, category];
    this.queryChange.emit({ categories });
  }

  protected clear(): void {
    this.queryChange.emit({ q: '', city: '', categories: [] });
  }
}
