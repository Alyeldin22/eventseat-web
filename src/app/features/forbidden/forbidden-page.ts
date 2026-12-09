import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'es-forbidden-page',
  imports: [RouterLink, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-md py-16 text-center">
      <p class="text-6xl font-bold text-rose-600">403</p>
      <h1 class="mt-4 text-2xl font-semibold">{{ t('forbidden.title') }}</h1>
      <p class="mt-2 text-slate-600">{{ t('forbidden.message') }}</p>
      <a
        routerLink="/"
        class="mt-8 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
        >{{ t('forbidden.back') }}</a
      >
    </section>
  `,
})
export class ForbiddenPage {}
