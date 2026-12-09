import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/** Placeholder behind `roleGuard('ORGANIZER', 'ADMIN')`; event management lands on Day 3. */
@Component({
  selector: 'es-organizer-page',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-xl text-center">
      <h1 class="text-2xl font-bold">{{ t('organizer.title') }}</h1>
      <p class="mt-2 text-slate-600">{{ t('organizer.body') }}</p>
    </section>
  `,
})
export class OrganizerPage {}
