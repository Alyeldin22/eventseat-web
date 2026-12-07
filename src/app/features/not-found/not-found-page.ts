import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'es-not-found-page',
  imports: [RouterLink, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-md py-16 text-center">
      <p class="text-6xl font-bold text-indigo-600">404</p>
      <h1 class="mt-4 text-2xl font-semibold">{{ t('notFound.title') }}</h1>
      <p class="mt-2 text-slate-600">{{ t('notFound.message') }}</p>
      <a
        routerLink="/"
        class="mt-8 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
        >{{ t('notFound.back') }}</a
      >
    </section>
  `,
})
export class NotFoundPage {}
