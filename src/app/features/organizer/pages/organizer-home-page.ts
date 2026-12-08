import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/** Placeholder behind roleGuard('ORGANIZER', 'ADMIN'); event management lands on Day 3. */
@Component({
  selector: 'es-organizer-home-page',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t; prefix: 'auth.organizer'" class="mx-auto max-w-xl">
      <h1 class="text-3xl font-bold tracking-tight">{{ t('title') }}</h1>
      <p class="mt-4 text-slate-600">{{ t('body') }}</p>
    </section>
  `,
})
export class OrganizerHomePage {}
