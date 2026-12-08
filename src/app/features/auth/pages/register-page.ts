import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { SELF_SERVICE_ROLES, type SelfServiceRole } from '../../../core/auth/auth.models';
import { AuthStore } from '../../../core/auth/auth.store';
import { safeReturnUrl } from '../../../core/auth/return-url';
import { errorKeyOf } from '../../../core/http/api-error';
import { FieldError } from '../../../shared/forms/field-error';
import {
  firstValidationMessage,
  type ValidationMessage,
} from '../../../shared/forms/validation-messages';
import { matchFields, passwordStrength } from '../../../shared/forms/validators';

type RegisterField = 'name' | 'email' | 'password' | 'confirmPassword';

/** Mirrors the API's register schema so most mistakes never leave the browser. */
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

@Component({
  selector: 'es-register-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'auth'" class="mx-auto max-w-md">
      <h1 class="text-3xl font-bold tracking-tight">{{ t('register.title') }}</h1>
      <p class="mt-2 text-slate-600">{{ t('register.subtitle') }}</p>

      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        novalidate
        class="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label for="register-name" class="block text-sm font-medium">{{
            t('fields.name')
          }}</label>
          <input
            id="register-name"
            formControlName="name"
            autocomplete="name"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            [attr.aria-invalid]="showErrors('name')"
            [attr.aria-describedby]="showErrors('name') ? 'register-name-error' : null"
          />
          <es-field-error errorId="register-name-error" [message]="messageFor('name')" />
        </div>

        <div>
          <label for="register-email" class="block text-sm font-medium">
            {{ t('fields.email') }}
          </label>
          <input
            id="register-email"
            type="email"
            formControlName="email"
            autocomplete="email"
            dir="ltr"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            [attr.aria-invalid]="showErrors('email')"
            [attr.aria-describedby]="showErrors('email') ? 'register-email-error' : null"
          />
          <es-field-error errorId="register-email-error" [message]="messageFor('email')" />
        </div>

        <div>
          <label for="register-password" class="block text-sm font-medium">
            {{ t('fields.password') }}
          </label>
          <div class="relative mt-1">
            <input
              id="register-password"
              formControlName="password"
              autocomplete="new-password"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 pe-20 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              [type]="passwordVisible() ? 'text' : 'password'"
              [attr.aria-invalid]="showErrors('password')"
              aria-describedby="register-password-hint register-password-error"
            />
            <button
              type="button"
              class="absolute inset-y-0 end-0 px-3 text-sm font-medium text-indigo-700 hover:text-indigo-900"
              [attr.aria-pressed]="passwordVisible()"
              (click)="passwordVisible.set(!passwordVisible())"
            >
              {{ passwordVisible() ? t('hidePassword') : t('showPassword') }}
            </button>
          </div>
          <p id="register-password-hint" class="mt-1 text-xs text-slate-500">
            {{ t('passwordHint') }}
          </p>
          <es-field-error errorId="register-password-error" [message]="messageFor('password')" />
        </div>

        <div>
          <label for="register-confirm" class="block text-sm font-medium">
            {{ t('fields.confirmPassword') }}
          </label>
          <input
            id="register-confirm"
            formControlName="confirmPassword"
            autocomplete="new-password"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            [type]="passwordVisible() ? 'text' : 'password'"
            [attr.aria-invalid]="showErrors('confirmPassword')"
            [attr.aria-describedby]="
              showErrors('confirmPassword') ? 'register-confirm-error' : null
            "
          />
          <es-field-error
            errorId="register-confirm-error"
            [message]="messageFor('confirmPassword')"
          />
        </div>

        <fieldset>
          <legend class="text-sm font-medium">{{ t('fields.role') }}</legend>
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
                {{ t('roleOptions.' + role) }}
              </label>
            }
          </div>
        </fieldset>

        @if (errorKey(); as key) {
          <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <ng-container *transloco="let root">{{ root(key) }}</ng-container>
          </p>
        }

        <button
          type="submit"
          class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          [disabled]="submitting()"
        >
          {{ submitting() ? t('register.submitting') : t('register.submit') }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        {{ t('register.haveAccount') }}
        <a
          routerLink="/auth/login"
          [queryParams]="{ returnUrl: returnUrl() }"
          class="font-semibold text-indigo-700 hover:underline"
          >{{ t('register.toLogin') }}</a
        >
      </p>
    </section>
  `,
})
export class RegisterPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly returnUrl = input<string | undefined>(undefined);

  protected readonly roles = SELF_SERVICE_ROLES;
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(PASSWORD_MIN),
          Validators.maxLength(PASSWORD_MAX),
          passwordStrength,
        ],
      ],
      confirmPassword: ['', [Validators.required]],
      role: ['ATTENDEE' as SelfServiceRole],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly passwordVisible = signal(false);

  protected showErrors(field: RegisterField): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected messageFor(field: RegisterField): ValidationMessage | null {
    return this.showErrors(field) ? firstValidationMessage(this.form.controls[field].errors) : null;
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorKey.set(null);

    const { name, email, password, role } = this.form.getRawValue();
    this.store
      .register({ name: name.trim(), email: email.trim(), password, role })
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
        error: (error: unknown) => this.errorKey.set(errorKeyOf(error)),
      });
  }
}
