import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageSwitcher } from '../../shared/ui/language-switcher/language-switcher';
import { AuthStore } from '../auth/auth.store';

@Component({
  selector: 'es-app-header',
  imports: [RouterLink, RouterLinkActive, TranslocoDirective, LanguageSwitcher],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header *transloco="let t" class="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <a routerLink="/" class="flex items-center gap-2 text-lg font-bold text-indigo-700">
          <span
            aria-hidden="true"
            class="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white"
            >ES</span
          >
          {{ t('app.name') }}
        </a>

        <nav [attr.aria-label]="t('nav.main')" class="flex-1">
          <ul class="flex gap-4 text-sm font-medium">
            <li>
              <a
                routerLink="/"
                routerLinkActive="text-indigo-700"
                [routerLinkActiveOptions]="{ exact: true }"
                ariaCurrentWhenActive="page"
                class="text-slate-600 hover:text-indigo-700"
                >{{ t('nav.home') }}</a
              >
            </li>
            @if (auth.hasRole('ORGANIZER', 'ADMIN')) {
              <li>
                <a
                  routerLink="/organizer"
                  routerLinkActive="text-indigo-700"
                  ariaCurrentWhenActive="page"
                  class="text-slate-600 hover:text-indigo-700"
                  data-testid="organizer-link"
                  >{{ t('nav.organizer') }}</a
                >
              </li>
            }
          </ul>
        </nav>

        <div class="flex items-center gap-3 text-sm" data-testid="account-area">
          @if (auth.user(); as user) {
            <a
              routerLink="/account"
              routerLinkActive="text-indigo-700"
              ariaCurrentWhenActive="page"
              class="font-medium text-slate-700 hover:text-indigo-700"
              [attr.title]="t('nav.account')"
              >{{ user.name }}</a
            >
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              (click)="signOut()"
            >
              {{ t('nav.signOut') }}
            </button>
          } @else if (auth.status() === 'anonymous') {
            <a routerLink="/auth/login" class="font-medium text-slate-700 hover:text-indigo-700">{{
              t('nav.signIn')
            }}</a>
            <a
              routerLink="/auth/register"
              class="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
              >{{ t('nav.register') }}</a
            >
          }
        </div>

        <es-language-switcher />
      </div>
    </header>
  `,
})
export class AppHeader {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  signOut(): void {
    this.auth
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.router.navigateByUrl('/'));
  }
}
