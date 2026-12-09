import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../../core/auth/auth.store';
import { ApiError, ClientErrorCode } from '../../../core/http/api-error';
import { FieldError } from '../../../shared/ui/field-error/field-error';
import { safeReturnUrl } from '../return-url';
import { authFormClasses } from './auth-form.styles';

@Component({
  selector: 'es-login-page',
  imports: [ReactiveFormsModule, RouterLink, TranslocoDirective, FieldError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" [class]="css.card">
      <h1 class="text-2xl font-bold">{{ t('auth.login.title') }}</h1>
      <p class="mt-1 text-slate-600">{{ t('auth.login.subtitle') }}</p>

      @if (reason() === 'expired' && !errorKey()) {
        <p [class]="css.notice" class="mt-6" role="status">{{ t('auth.login.sessionExpired') }}</p>
      }
      @if (errorKey(); as key) {
        <p [class]="css.alert" class="mt-6" role="alert" data-testid="form-error">{{ t(key) }}</p>
      }

      <form class="mt-6 space-y-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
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
              autocomplete="current-password"
              dir="ltr"
              formControlName="password"
              [class]="css.input"
              class="pe-20"
              [attr.aria-invalid]="form.controls.password.touched && form.controls.password.invalid"
              aria-describedby="password-error"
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
          <es-field-error
            id="password-error"
            [errors]="form.controls.password.errors"
            [show]="form.controls.password.touched"
          />
        </div>

        <button type="submit" [class]="css.submit" [disabled]="submitting()">
          {{ submitting() ? t('auth.login.submitting') : t('auth.login.submit') }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        {{ t('auth.login.noAccount') }}
        <a
          routerLink="/auth/register"
          [queryParams]="{ returnUrl: returnUrl() }"
          class="font-medium text-indigo-700 hover:underline"
          >{{ t('auth.login.registerLink') }}</a
        >
      </p>
    </section>
  `,
})
export class LoginPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  /** Bound from the query string by the router. */
  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  protected readonly css = authFormClasses;
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorKey.set(null);

    this.store.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
      error: (error: unknown) => {
        this.submitting.set(false);
        this.form.controls.password.reset();
        this.errorKey.set(
          error instanceof ApiError
            ? error.translationKey
            : `errors.${ClientErrorCode.UNKNOWN_ERROR}`,
        );
      },
    });
  }
}
