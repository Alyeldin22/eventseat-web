import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { type SelfServiceRole } from '../../../core/auth/auth.models';
import { AuthStore } from '../../../core/auth/auth.store';
import { ApiError, ClientErrorCode } from '../../../core/http/api-error';
import { passwordValidators } from '../../../shared/forms/password.validators';
import { FieldError } from '../../../shared/ui/field-error/field-error';
import { safeReturnUrl } from '../return-url';
import { authFormClasses } from './auth-form.styles';

const ROLE_OPTIONS: readonly SelfServiceRole[] = ['ATTENDEE', 'ORGANIZER'];

@Component({
  selector: 'es-register-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" [class]="css.card">
      <h1 class="text-2xl font-bold">{{ t('auth.register.title') }}</h1>
      <p class="mt-1 text-slate-600">{{ t('auth.register.subtitle') }}</p>

      @if (errorKey(); as key) {
        <p [class]="css.alert" class="mt-6" role="alert" data-testid="form-error">{{ t(key) }}</p>
      }

      <form class="mt-6 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div>
          <label for="name" [class]="css.label">{{ t('auth.fields.name') }}</label>
          <input
            id="name"
            autocomplete="name"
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
          <label for="email" [class]="css.label">{{ t('auth.fields.email') }}</label>
          <input
            id="email"
            type="email"
            autocomplete="email"
            inputmode="email"
            dir="ltr"
            formControlName="email"
            [class]="css.input"
            [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid"
            aria-describedby="email-error"
          />
          <es-field-error
            id="email-error"
            [errors]="form.controls.email.errors"
            [show]="form.controls.email.touched"
          />
        </div>

        <div>
          <label for="password" [class]="css.label">{{ t('auth.fields.password') }}</label>
          <div class="relative">
            <input
              id="password"
              [type]="showPassword() ? 'text' : 'password'"
              autocomplete="new-password"
              dir="ltr"
              formControlName="password"
              [class]="css.input"
              class="pe-20"
              [attr.aria-invalid]="form.controls.password.touched && form.controls.password.invalid"
              aria-describedby="password-hint password-error"
            />
            <button
              type="button"
              class="absolute inset-y-0 end-0 px-3 text-sm font-medium text-indigo-700"
              [attr.aria-pressed]="showPassword()"
              (click)="showPassword.set(!showPassword())"
            >
              {{ showPassword() ? t('auth.hidePassword') : t('auth.showPassword') }}
            </button>
          </div>
          <p id="password-hint" class="mt-1 text-xs text-slate-500">{{ t('auth.passwordHint') }}</p>
          <es-field-error
            id="password-error"
            [errors]="form.controls.password.errors"
            [show]="form.controls.password.touched"
          />
        </div>

        <fieldset>
          <legend [class]="css.label">{{ t('auth.fields.role') }}</legend>
          <div class="mt-2 grid grid-cols-2 gap-3">
            @for (role of roles; track role) {
              <label
                class="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50"
              >
                <input
                  type="radio"
                  formControlName="role"
                  [value]="role"
                  class="accent-indigo-600"
                />
                {{ t('auth.roleOptions.' + role) }}
              </label>
            }
          </div>
        </fieldset>

        <button type="submit" [class]="css.submit" [disabled]="submitting()">
          {{ submitting() ? t('auth.register.submitting') : t('auth.register.submit') }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        {{ t('auth.register.haveAccount') }}
        <a
          routerLink="/auth/login"
          [queryParams]="{ returnUrl: returnUrl() }"
          class="font-medium text-indigo-700 hover:underline"
          >{{ t('auth.register.loginLink') }}</a
        >
      </p>
    </section>
  `,
})
export class RegisterPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();

  protected readonly css = authFormClasses;
  protected readonly roles = ROLE_OPTIONS;
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', passwordValidators],
    role: ['ATTENDEE' as SelfServiceRole, Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorKey.set(null);

    this.store.register(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
      error: (error: unknown) => {
        this.submitting.set(false);
        if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_REGISTERED') {
          // Show it next to the field it is about.
          this.form.controls.email.setErrors({ server: error.translationKey });
          return;
        }
        this.errorKey.set(
          error instanceof ApiError
            ? error.translationKey
            : `errors.${ClientErrorCode.UNKNOWN_ERROR}`,
        );
      },
    });
  }
}
