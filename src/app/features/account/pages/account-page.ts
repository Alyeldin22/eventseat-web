import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { AuthStore } from '../../../core/auth/auth.store';
import { errorKeyOf } from '../../../core/http/api-error';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocalizedDatePipe } from '../../../shared/pipes/localized-date.pipe';

@Component({
  selector: 'es-account-page',
  imports: [TranslocoDirective, LocalizedDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'auth'" class="mx-auto max-w-xl">
      <h1 class="text-3xl font-bold tracking-tight">{{ t('account.title') }}</h1>

      @if (auth.user(); as user) {
        <div class="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p class="text-xl font-semibold">{{ user.name }}</p>
          <p class="text-slate-600" dir="ltr">{{ user.email }}</p>

          <dl class="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt class="text-slate-500">{{ t('account.role') }}</dt>
              <dd class="mt-1">
                <span
                  class="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700"
                  data-testid="role"
                  >{{ t('roles.' + user.role) }}</span
                >
              </dd>
            </div>
            <div>
              <dt class="text-slate-500">{{ t('account.memberSince') }}</dt>
              <dd class="mt-1 font-medium">
                {{ user.createdAt | localizedDate: language.current() }}
              </dd>
            </div>
          </dl>

          @if (errorKey(); as key) {
            <p role="alert" class="mt-6 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              <ng-container *transloco="let root">{{ root(key) }}</ng-container>
            </p>
          }

          <div class="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              class="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              [disabled]="busy()"
              (click)="signOut()"
            >
              {{ t('account.signOut') }}
            </button>
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-4 py-2 font-medium hover:bg-slate-50 disabled:opacity-60"
              [disabled]="busy()"
              (click)="signOutEverywhere()"
            >
              {{ t('account.signOutEverywhere') }}
            </button>
          </div>
        </div>
      }
    </section>
  `,
})
export class AccountPage {
  protected readonly auth = inject(AuthStore);
  protected readonly language = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly busy = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  signOut(): void {
    this.busy.set(true);
    this.auth
      .logout()
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => void this.router.navigateByUrl('/'));
  }

  signOutEverywhere(): void {
    this.busy.set(true);
    this.errorKey.set(null);
    this.auth
      .logoutEverywhere()
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/auth/login'),
        error: (error: unknown) => this.errorKey.set(errorKeyOf(error)),
      });
  }
}
