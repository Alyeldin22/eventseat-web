import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageSwitcher } from '../../shared/ui/language-switcher/language-switcher';

@Component({
  selector: 'es-app-header',
  imports: [RouterLink, RouterLinkActive, TranslocoDirective, LanguageSwitcher],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header *transloco="let t" class="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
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
          </ul>
        </nav>

        <es-language-switcher />
      </div>
    </header>
  `,
})
export class AppHeader {}
