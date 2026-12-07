import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AppHeader } from './core/layout/app-header';

@Component({
  selector: 'es-root',
  imports: [RouterOutlet, TranslocoDirective, AppHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <a
        href="#main"
        class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
        >{{ t('app.skipToContent') }}</a
      >
      <div class="flex min-h-dvh flex-col">
        <es-app-header />
        <main id="main" tabindex="-1" class="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
          <router-outlet />
        </main>
        <footer class="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
          {{ t('app.footer') }}
        </footer>
      </div>
    </ng-container>
  `,
})
export class App {}
