import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  type FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { errorKeyOf } from '../../../core/http/api-error';
import { FieldError } from '../../../shared/ui/field-error/field-error';
import { SeatMapPreview } from '../../venues/components/seat-map-preview';
import {
  LAYOUT_TYPES,
  type LayoutConfig,
  type LayoutType,
  type VenueLayoutPreview,
} from '../../venues/data-access/venue.models';
import { VenuesApi } from '../../venues/data-access/venues.api';
import {
  DEFAULT_LAYOUT,
  integer,
  LAYOUT_FIELDS,
  type LayoutFormValue,
  parseStandList,
  toLayoutConfig,
} from '../data-access/venue-form';
import { formClasses } from './organizer-form.styles';

const PREVIEW_DEBOUNCE_MS = 400;

type PreviewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; preview: VenueLayoutPreview }
  | { status: 'invalid' };

/**
 * Venue creation. The seat map is generated on the server by the layout
 * factory; while the organizer edits the numbers, a debounced preview call
 * shows the real capacity and map before anything is saved.
 */
@Component({
  selector: 'es-venue-form-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError, SeatMapPreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" [class]="css.card">
      <h1 class="text-2xl font-bold">{{ t('organizer.venueForm.title') }}</h1>

      @if (errorKey(); as key) {
        <p [class]="css.alert" class="mt-6" role="alert" data-testid="form-error">{{ t(key) }}</p>
      }

      <form class="mt-6 space-y-6" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="grid gap-6 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="name" [class]="css.label">{{ t('organizer.venueForm.name') }}</label>
            <input
              id="name"
              formControlName="name"
              [class]="css.input"
              [attr.aria-invalid]="form.controls.name.touched && form.controls.name.invalid"
              aria-describedby="name-error"
            />
            <es-field-error
              id="name-error"
              [errors]="form.controls.name.errors"
              [show]="form.controls.name.touched"
            />
          </div>
          <div>
            <label for="city" [class]="css.label">{{ t('organizer.venueForm.city') }}</label>
            <input
              id="city"
              formControlName="city"
              [class]="css.input"
              [attr.aria-invalid]="form.controls.city.touched && form.controls.city.invalid"
              aria-describedby="city-error"
            />
            <es-field-error
              id="city-error"
              [errors]="form.controls.city.errors"
              [show]="form.controls.city.touched"
            />
          </div>
          <div>
            <label for="address" [class]="css.label">{{ t('organizer.venueForm.address') }}</label>
            <input
              id="address"
              formControlName="address"
              [class]="css.input"
              [attr.aria-invalid]="form.controls.address.touched && form.controls.address.invalid"
              aria-describedby="address-error"
            />
            <es-field-error
              id="address-error"
              [errors]="form.controls.address.errors"
              [show]="form.controls.address.touched"
            />
          </div>
        </div>

        <fieldset formGroupName="layout" class="space-y-4">
          <legend class="text-base font-semibold">{{ t('organizer.venueForm.layout') }}</legend>
          <div role="radiogroup" class="flex flex-wrap gap-2">
            @for (type of layoutTypes; track type) {
              <label
                class="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 has-[:checked]:text-indigo-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300"
              >
                <input
                  type="radio"
                  formControlName="type"
                  [value]="type"
                  class="sr-only"
                  [attr.data-testid]="'layout-' + type"
                />
                {{ t('venues.layoutTypes.' + type) }}
              </label>
            }
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            @for (field of fields(); track field.name) {
              <div>
                <label [for]="field.name" [class]="css.label">{{ t(field.labelKey) }}</label>
                <input
                  [id]="field.name"
                  type="number"
                  dir="ltr"
                  [min]="field.min"
                  [max]="field.max"
                  step="1"
                  [formControlName]="field.name"
                  [class]="css.input"
                  [attr.aria-invalid]="
                    layoutControl(field.name).touched && layoutControl(field.name).invalid
                  "
                  [attr.aria-describedby]="field.name + '-error'"
                />
                <es-field-error
                  [id]="field.name + '-error'"
                  [errors]="layoutControl(field.name).errors"
                  [show]="layoutControl(field.name).touched"
                />
              </div>
            }
            @if (layoutType() === 'STADIUM') {
              <div>
                <label for="vipStands" [class]="css.label">{{
                  t('organizer.venueForm.fields.vipStands')
                }}</label>
                <input
                  id="vipStands"
                  dir="ltr"
                  formControlName="vipStands"
                  [class]="css.input"
                  aria-describedby="vipStands-hint vipStands-error"
                />
                <p id="vipStands-hint" [class]="css.hint">
                  {{ t('organizer.venueForm.fields.vipStandsHint') }}
                </p>
                <es-field-error id="vipStands-error" [errors]="vipStandsErrors()" [show]="true" />
              </div>
            }
          </div>
        </fieldset>

        <div class="rounded-xl bg-slate-50 p-4" aria-live="polite">
          @switch (preview().status) {
            @case ('loading') {
              <p class="text-sm text-slate-600">{{ t('organizer.venueForm.calculating') }}</p>
            }
            @case ('ready') {
              @if (readyPreview(); as p) {
                <p class="mb-3 font-semibold" data-testid="capacity">
                  {{ t('organizer.venueForm.capacity', { count: p.capacity }) }}
                </p>
                <es-seat-map-preview
                  [sections]="p.sections"
                  [layoutType]="layoutType()"
                  [venueName]="form.controls.name.value"
                />
              }
            }
          }
        </div>

        <div class="flex flex-wrap justify-end gap-3">
          <a routerLink="/organizer" [class]="css.secondary">{{ t('organizer.venueForm.back') }}</a>
          <button type="submit" [class]="css.submit" [disabled]="submitting()">
            {{ submitting() ? t('organizer.venueForm.saving') : t('organizer.venueForm.submit') }}
          </button>
        </div>
      </form>
    </section>
  `,
})
export class VenueFormPage {
  private readonly venues = inject(VenuesApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly css = formClasses;
  protected readonly layoutTypes = LAYOUT_TYPES;
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  private readonly count = (value: number) =>
    this.fb.control(value, [Validators.required, integer]);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    address: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    layout: this.fb.group({
      type: this.fb.control<LayoutType>(DEFAULT_LAYOUT.type),
      orchestraRows: this.count(DEFAULT_LAYOUT.orchestraRows),
      balconyRows: this.count(DEFAULT_LAYOUT.balconyRows),
      seatsPerRow: this.count(DEFAULT_LAYOUT.seatsPerRow),
      rowWidening: this.count(DEFAULT_LAYOUT.rowWidening),
      premiumRows: this.count(DEFAULT_LAYOUT.premiumRows),
      stands: this.count(DEFAULT_LAYOUT.stands),
      rowsPerStand: this.count(DEFAULT_LAYOUT.rowsPerStand),
      vipStands: [DEFAULT_LAYOUT.vipStands],
      rows: this.count(DEFAULT_LAYOUT.rows),
      aisleEvery: this.count(DEFAULT_LAYOUT.aisleEvery),
    }),
  });

  private readonly layoutValue = toSignal(
    this.form.controls.layout.valueChanges.pipe(
      startWith(this.form.controls.layout.value),
      map(() => this.form.controls.layout.getRawValue() as LayoutFormValue),
    ),
    { requireSync: true },
  );

  protected readonly layoutType = computed(() => this.layoutValue().type);
  protected readonly fields = computed(() => LAYOUT_FIELDS[this.layoutType()]);
  protected readonly vipStandsErrors = computed(() => {
    const value = this.layoutValue();
    return parseStandList(value.vipStands, value.stands) === null ? { standList: true } : null;
  });

  protected readonly preview = toSignal(
    this.form.controls.layout.valueChanges.pipe(
      startWith(null),
      debounceTime(PREVIEW_DEBOUNCE_MS),
      map(() => this.validLayout()),
      switchMap((layout) => {
        if (!layout) return of<PreviewState>({ status: 'invalid' });
        return this.venues.preview(layout).pipe(
          map((preview): PreviewState => ({ status: 'ready', preview })),
          catchError(() => of<PreviewState>({ status: 'invalid' })),
          startWith<PreviewState>({ status: 'loading' }),
        );
      }),
    ),
    { initialValue: { status: 'idle' } as PreviewState },
  );

  protected readonly readyPreview = computed(() => {
    const state = this.preview();
    return state.status === 'ready' ? state.preview : null;
  });

  constructor() {
    // Min/max depend on the layout type, so they are (re)applied when it changes.
    this.form.controls.layout.controls.type.valueChanges
      .pipe(startWith(DEFAULT_LAYOUT.type), takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => this.applyLimits(type));
  }

  protected layoutControl(name: keyof LayoutFormValue): FormControl {
    return this.form.controls.layout.get(name) as FormControl;
  }

  protected submit(): void {
    const layout = this.validLayout();
    if (this.form.invalid || !layout) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorKey.set(null);
    const { name, city, address } = this.form.getRawValue();

    this.venues
      .create({ name: name.trim(), city: city.trim(), address: address.trim(), layout })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (venue) =>
          void this.router.navigate(['/organizer/events/new'], {
            queryParams: { venueId: venue.id },
          }),
        error: (error: unknown) => {
          this.submitting.set(false);
          this.errorKey.set(errorKeyOf(error));
        },
      });
  }

  /** The layout config when every field the current type uses is valid. */
  private validLayout(): LayoutConfig | null {
    const value = this.form.controls.layout.getRawValue() as LayoutFormValue;
    const fieldsValid = LAYOUT_FIELDS[value.type].every(
      (field) => this.layoutControl(field.name).valid,
    );
    return fieldsValid ? toLayoutConfig(value) : null;
  }

  private applyLimits(type: LayoutType): void {
    for (const field of LAYOUT_FIELDS[type]) {
      const control = this.layoutControl(field.name);
      control.setValidators([
        Validators.required,
        integer,
        Validators.min(field.min),
        Validators.max(field.max),
      ]);
      control.updateValueAndValidity({ emitEvent: false });
    }
  }
}
