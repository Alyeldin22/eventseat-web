import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  type OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { ApiError, errorKeyOf } from '../../../core/http/api-error';
import { FieldError } from '../../../shared/ui/field-error/field-error';
import {
  CURRENCIES,
  EVENT_CATEGORIES,
  type EventStatus,
  type UpdateEventRequest,
} from '../../events/data-access/event.models';
import { EventsApi } from '../../events/data-access/events.api';
import { type VenueSummary } from '../../venues/data-access/venue.models';
import { VenuesApi } from '../../venues/data-access/venues.api';
import {
  endsAfterStart,
  type EventFormValue,
  httpsUrl,
  toCreateRequest,
  toEventRequest,
  toFormValue,
} from '../data-access/event-form';
import { formClasses } from './organizer-form.styles';

interface ConflictDetails {
  title?: string;
}

const PRICE_FIELDS = [
  { control: 'standardPrice', category: 'STANDARD' },
  { control: 'premiumPrice', category: 'PREMIUM' },
  { control: 'vipPrice', category: 'VIP' },
  { control: 'accessiblePrice', category: 'ACCESSIBLE' },
] as const;

/** Create (`/organizer/events/new`) and edit (`/organizer/events/:id/edit`) in one form. */
@Component({
  selector: 'es-event-form-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" [class]="css.card">
      <h1 class="text-2xl font-bold">
        {{ isEdit() ? t('organizer.eventForm.editTitle') : t('organizer.eventForm.createTitle') }}
      </h1>

      @if (errorKey(); as key) {
        <div [class]="css.alert" class="mt-6" role="alert" data-testid="form-error">
          <p>{{ t(key) }}</p>
          @if (conflictTitle(); as title) {
            <p class="mt-1 font-medium">{{ t('organizer.eventForm.conflict', { title }) }}</p>
          }
        </div>
      }

      <form class="mt-6 space-y-6" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div>
          <label for="title" [class]="css.label">{{ t('organizer.eventForm.title') }}</label>
          <input
            id="title"
            formControlName="title"
            [class]="css.input"
            [attr.aria-invalid]="invalid('title')"
            aria-describedby="title-error"
          />
          <es-field-error
            id="title-error"
            [errors]="form.controls.title.errors"
            [show]="form.controls.title.touched"
          />
        </div>

        <div>
          <label for="description" [class]="css.label">{{
            t('organizer.eventForm.description')
          }}</label>
          <textarea
            id="description"
            rows="4"
            formControlName="description"
            [class]="css.input"
            aria-describedby="description-error"
          ></textarea>
          <es-field-error
            id="description-error"
            [errors]="form.controls.description.errors"
            [show]="form.controls.description.touched"
          />
        </div>

        <div class="grid gap-6 sm:grid-cols-2">
          <div>
            <label for="category" [class]="css.label">{{
              t('organizer.eventForm.category')
            }}</label>
            <select id="category" formControlName="category" [class]="css.input">
              @for (category of categories; track category) {
                <option [value]="category">{{ t('events.categories.' + category) }}</option>
              }
            </select>
          </div>
          <div>
            <label for="venueId" [class]="css.label">{{ t('organizer.eventForm.venue') }}</label>
            <select
              id="venueId"
              formControlName="venueId"
              [class]="css.input"
              [attr.aria-invalid]="invalid('venueId')"
              aria-describedby="venue-error venue-hint"
            >
              <option value="" disabled>{{ t('organizer.eventForm.venuePlaceholder') }}</option>
              @for (venue of venues(); track venue.id) {
                <option [value]="venue.id">
                  {{ venue.name }} · {{ venue.city }} ({{
                    t('events.details.seats', { count: venue.capacity })
                  }})
                </option>
              }
            </select>
            <es-field-error
              id="venue-error"
              [errors]="form.controls.venueId.errors"
              [show]="form.controls.venueId.touched"
            />
            <p id="venue-hint" [class]="css.hint">
              @if (venueLocked()) {
                {{ t('organizer.eventForm.venueLocked') }}
              } @else if (venuesLoaded() && venues().length === 0) {
                {{ t('organizer.eventForm.noVenues') }}
                <a
                  routerLink="/organizer/venues/new"
                  class="font-medium text-indigo-700 hover:underline"
                  >{{ t('organizer.eventForm.createVenue') }}</a
                >
              }
            </p>
          </div>
        </div>

        <div class="grid gap-6 sm:grid-cols-2">
          <div>
            <label for="startsAt" [class]="css.label">{{
              t('organizer.eventForm.startsAt')
            }}</label>
            <input
              id="startsAt"
              type="datetime-local"
              formControlName="startsAt"
              [class]="css.input"
              [attr.aria-invalid]="invalid('startsAt')"
              aria-describedby="startsAt-error"
            />
            <es-field-error
              id="startsAt-error"
              [errors]="form.controls.startsAt.errors"
              [show]="form.controls.startsAt.touched"
            />
          </div>
          <div>
            <label for="endsAt" [class]="css.label">{{ t('organizer.eventForm.endsAt') }}</label>
            <input
              id="endsAt"
              type="datetime-local"
              formControlName="endsAt"
              [class]="css.input"
              [attr.aria-invalid]="invalid('endsAt')"
              aria-describedby="endsAt-error"
            />
            <es-field-error
              id="endsAt-error"
              [errors]="form.controls.endsAt.errors"
              [show]="form.controls.endsAt.touched"
            />
          </div>
        </div>

        <fieldset class="space-y-4">
          <legend class="text-base font-semibold">{{ t('organizer.eventForm.prices') }}</legend>
          <p [class]="css.hint">{{ t('organizer.eventForm.priceHint') }}</p>
          <div class="grid gap-4 sm:grid-cols-5">
            <div>
              <label for="currency" [class]="css.label">{{
                t('organizer.eventForm.currency')
              }}</label>
              <select id="currency" formControlName="currency" [class]="css.input" dir="ltr">
                @for (currency of currencies; track currency) {
                  <option [value]="currency">{{ currency }}</option>
                }
              </select>
            </div>
            @for (price of priceFields; track price.control) {
              <div>
                <label [for]="price.control" [class]="css.label">{{
                  t('venues.seatCategories.' + price.category)
                }}</label>
                <input
                  [id]="price.control"
                  type="number"
                  min="0"
                  step="0.01"
                  inputmode="decimal"
                  dir="ltr"
                  [formControlName]="price.control"
                  [class]="css.input"
                  [attr.aria-invalid]="invalid(price.control)"
                  [attr.aria-describedby]="price.control + '-error'"
                />
                <es-field-error
                  [id]="price.control + '-error'"
                  [errors]="form.controls[price.control].errors"
                  [show]="form.controls[price.control].touched"
                />
              </div>
            }
          </div>
        </fieldset>

        <div class="grid gap-6 sm:grid-cols-2">
          <div>
            <label for="tags" [class]="css.label">{{ t('organizer.eventForm.tags') }}</label>
            <input
              id="tags"
              formControlName="tags"
              [class]="css.input"
              aria-describedby="tags-hint"
            />
            <p id="tags-hint" [class]="css.hint">{{ t('organizer.eventForm.tagsHint') }}</p>
          </div>
          <div>
            <label for="imageUrl" [class]="css.label">{{
              t('organizer.eventForm.imageUrl')
            }}</label>
            <input
              id="imageUrl"
              type="url"
              dir="ltr"
              formControlName="imageUrl"
              placeholder="https://"
              [class]="css.input"
              [attr.aria-invalid]="invalid('imageUrl')"
              aria-describedby="imageUrl-error"
            />
            <es-field-error
              id="imageUrl-error"
              [errors]="form.controls.imageUrl.errors"
              [show]="form.controls.imageUrl.touched"
            />
          </div>
        </div>

        @if (!isEdit()) {
          <label class="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              formControlName="publish"
              class="size-4 rounded border-slate-300"
            />
            {{ t('organizer.eventForm.publish') }}
          </label>
        }

        <div class="flex flex-wrap justify-end gap-3">
          <a routerLink="/organizer" [class]="css.secondary">{{ t('organizer.eventForm.back') }}</a>
          <button type="submit" [class]="css.submit" [disabled]="submitting()">
            {{
              submitting()
                ? t('organizer.eventForm.saving')
                : isEdit()
                  ? t('organizer.eventForm.submitEdit')
                  : t('organizer.eventForm.submitCreate')
            }}
          </button>
        </div>
      </form>
    </section>
  `,
})
export class EventFormPage implements OnInit {
  /** Route param in edit mode. */
  readonly id = input<string>();
  /** `?venueId=` preselects a venue (used right after creating one). */
  readonly venueId = input<string>();

  private readonly events = inject(EventsApi);
  private readonly venuesApi = inject(VenuesApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly css = formClasses;
  protected readonly categories = EVENT_CATEGORIES;
  protected readonly currencies = CURRENCIES;
  protected readonly priceFields = PRICE_FIELDS;

  protected readonly venues = signal<VenueSummary[]>([]);
  protected readonly venuesLoaded = signal(false);
  protected readonly status = signal<EventStatus | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly conflictTitle = signal<string | null>(null);

  protected readonly isEdit = computed(() => Boolean(this.id()));
  protected readonly venueLocked = computed(() => this.isEdit() && this.status() !== 'DRAFT');

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group(
    {
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(140)]],
      description: ['', Validators.maxLength(5000)],
      category: this.fb.control<EventFormValue['category']>('CONCERT'),
      venueId: ['', Validators.required],
      startsAt: ['', Validators.required],
      endsAt: ['', Validators.required],
      currency: this.fb.control<EventFormValue['currency']>('EGP'),
      standardPrice: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
      premiumPrice: this.fb.control<number | null>(null, Validators.min(0)),
      vipPrice: this.fb.control<number | null>(null, Validators.min(0)),
      accessiblePrice: this.fb.control<number | null>(null, Validators.min(0)),
      tags: [''],
      imageUrl: ['', httpsUrl],
      publish: [false],
    },
    { validators: endsAfterStart },
  );

  ngOnInit(): void {
    this.venuesApi
      .list({ limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          this.venues.set(page.items);
          this.venuesLoaded.set(true);
        },
        error: (error: unknown) => this.errorKey.set(errorKeyOf(error)),
      });

    const id = this.id();
    if (id) {
      this.events
        .details(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: ({ event }) => {
            this.status.set(event.status);
            this.form.setValue(toFormValue(event));
            if (event.status !== 'DRAFT') this.form.controls.venueId.disable();
          },
          error: (error: unknown) => this.errorKey.set(errorKeyOf(error)),
        });
    } else if (this.venueId()) {
      this.form.controls.venueId.setValue(this.venueId() ?? '');
    }
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorKey.set(null);
    this.conflictTitle.set(null);

    const value = this.form.getRawValue();
    const id = this.id();
    let request$;
    if (id) {
      const changes: UpdateEventRequest = toEventRequest(value);
      // A published event keeps its venue; the API would reject a change anyway.
      if (this.venueLocked()) delete changes.venueId;
      request$ = this.events.update(id, changes);
    } else {
      request$ = this.events.create(toCreateRequest(value));
    }

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (event) => void this.router.navigate(['/events', event.id]),
      error: (error: unknown) => {
        this.submitting.set(false);
        this.errorKey.set(errorKeyOf(error));
        if (error instanceof ApiError && error.code === 'EVENT_SCHEDULE_CONFLICT') {
          this.conflictTitle.set((error.details as ConflictDetails | undefined)?.title ?? null);
        }
      },
    });
  }
}
