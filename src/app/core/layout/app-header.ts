import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { NotificationBell } from '../../features/notifications/components/notification-bell';
import { LanguageSwitcher } from '../../shared/ui/language-switcher/language-switcher';
import { AuthStore } from '../auth/auth.store';

@Component({
  selector: 'es-app-header',
  imports: [RouterLink, RouterLinkActive, TranslocoDirective, LanguageSwitcher, NotificationBell],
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
            <li>
              <a
                routerLink="/events"
                routerLinkActive="text-indigo-700"
                ariaCurrentWhenActive="page"
                class="text-slate-600 hover:text-indigo-700"
                data-testid="nav-events"
                >{{ t('nav.events') }}</a
              >
            </li>
            @if (auth.isAuthenticated()) {
              <li>
                <a
                  routerLink="/bookings"
                  routerLinkActive="text-indigo-700"
                  ariaCurrentWhenActive="page"
                  class="text-slate-600 hover:text-indigo-700"
                  data-testid="nav-bookings"
                  >{{ t('nav.bookings') }}</a
                >
              </li>
              <li>
                <a
                  routerLink="/tickets"
                  routerLinkActive="text-indigo-700"
                  ariaCurrentWhenActive="page"
                  class="text-slate-600 hover:text-indigo-700"
                  data-testid="nav-tickets"
                  >{{ t('nav.tickets') }}</a
                >
              </li>
            }
            @if (auth.hasRole('ORGANIZER', 'ADMIN')) {
              <li>
                <a
                  routerLink="/organizer"
                  routerLinkActive="text-indigo-700"
                  ariaCurrentWhenActive="page"
                  class="text-slate-600 hover:text-indigo-700"
                  data-testid="nav-organizer"
                  >{{ t('nav.organizer') }}</a
                >
              </li>
            }
          </ul>
        </nav>

        <div class="flex items-center gap-3 text-sm">
          @if (auth.user(); as user) {
            <es-notification-bell />
            <a
              routerLink="/account"
              class="font-medium text-slate-700 hover:text-indigo-700"
              [attr.title]="t('nav.signedInAs', { name: user.name })"
              data-testid="nav-account"
              >{{ user.name }}</a
            >
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              data-testid="sign-out"
              (click)="signOut()"
            >
              {{ t('nav.signOut') }}
            </button>
          } @else if (auth.status() === 'anonymous') {
            <a
              routerLink="/auth/login"
              class="font-medium text-slate-700 hover:text-indigo-700"
              data-testid="nav-sign-in"
              >{{ t('nav.signIn') }}</a
            >
            <a
              routerLink="/auth/register"
              class="rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
              >{{ t('nav.register') }}</a
            >
          }
          <es-language-switcher />
        </div>
      </div>
    </header>
  `,
})
export class AppHeader {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/'));
  }
}
