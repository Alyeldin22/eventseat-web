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
import { AuthStore } from '../../../core/auth/auth.store';
import { safeReturnUrl } from '../../../core/auth/return-url';
import { errorKeyOf } from '../../../core/http/api-error';
import { FieldError } from '../../../shared/forms/field-error';
import {
  firstValidationMessage,
  type ValidationMessage,
} from '../../../shared/forms/validation-messages';

type LoginField = 'email' | 'password';

@Component({
  selector: 'es-login-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'auth'" class="mx-auto max-w-md">
      <h1 class="text-3xl font-bold tracking-tight">{{ t('login.title') }}</h1>
      <p class="mt-2 text-slate-600">{{ t('login.subtitle') }}</p>

      @if (sessionNotice(); as notice) {
        <p role="status" class="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <ng-container *transloco="let root">{{ root(notice) }}</ng-container>
        </p>
      }

      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        novalidate
        class="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label for="login-email" class="block text-sm font-medium">{{ t('fields.email') }}</label>
          <input
            id="login-email"
            type="email"
            formControlName="email"
            autocomplete="email"
            dir="ltr"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            [attr.aria-invalid]="showErrors('email')"
            [attr.aria-describedby]="showErrors('email') ? 'login-email-error' : null"
          />
          <es-field-error errorId="login-email-error" [message]="messageFor('email')" />
        </div>

        <div>
          <label for="login-password" class="block text-sm font-medium">
            {{ t('fields.password') }}
          </label>
          <div class="relative mt-1">
            <input
              id="login-password"
              formControlName="password"
              autocomplete="current-password"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 pe-20 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              [type]="passwordVisible() ? 'text' : 'password'"
              [attr.aria-invalid]="showErrors('password')"
              [attr.aria-describedby]="showErrors('password') ? 'login-password-error' : null"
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
          <es-field-error errorId="login-password-error" [message]="messageFor('password')" />
        </div>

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
          {{ submitting() ? t('login.submitting') : t('login.submit') }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        {{ t('login.noAccount') }}
        <a
          routerLink="/auth/register"
          [queryParams]="{ returnUrl: returnUrl() }"
          class="font-semibold text-indigo-700 hover:underline"
          >{{ t('login.toRegister') }}</a
        >
      </p>
    </section>
  `,
})
export class LoginPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Bound from the `?returnUrl=` query parameter (withComponentInputBinding). */
  readonly returnUrl = input<string | undefined>(undefined);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly passwordVisible = signal(false);
  protected readonly sessionNotice = this.store.endedReasonKey;

  protected showErrors(field: LoginField): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected messageFor(field: LoginField): ValidationMessage | null {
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

    this.store
      .login(this.form.getRawValue())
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
