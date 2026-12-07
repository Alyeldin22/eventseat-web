import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { type SystemStatus } from '../data-access/system-status.models';

/** Presentational card: renders whatever status it is given and emits retries. */
@Component({
  selector: 'es-status-card',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      *transloco="let t; prefix: 'home.status'"
      class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      aria-labelledby="status-title"
    >
      <div class="flex items-center justify-between gap-4">
        <h2 id="status-title" class="text-lg font-semibold">{{ t('title') }}</h2>
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          [disabled]="status() === 'loading'"
          (click)="retry.emit()"
        >
          {{ t('retry') }}
        </button>
      </div>

      <dl class="mt-4 grid gap-3 text-sm" aria-live="polite">
        <div class="flex items-center justify-between">
          <dt class="text-slate-600">{{ t('api') }}</dt>
          <dd class="flex items-center gap-2 font-medium" data-testid="api-status">
            <span
              aria-hidden="true"
              class="size-2.5 rounded-full"
              [class.bg-emerald-500]="status() === 'up'"
              [class.bg-rose-500]="status() === 'down'"
              [class.bg-amber-400]="status() === 'loading' || status() === 'idle'"
            ></span>
            @switch (status()) {
              @case ('up') {
                {{ t('up') }}
              }
              @case ('down') {
                {{ t('down') }}
              }
              @default {
                {{ t('checking') }}
              }
            }
          </dd>
        </div>
        @if (status() === 'up' && latencyMs() !== null) {
          <div class="flex items-center justify-between">
            <dt class="text-slate-600">{{ t('database') }}</dt>
            <dd class="font-medium tabular-nums">{{ t('latency', { ms: latencyMs() }) }}</dd>
          </div>
        }
      </dl>

      @if (errorKey(); as key) {
        <p role="alert" class="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <ng-container *transloco="let root">{{ root(key) }}</ng-container>
        </p>
      }
    </section>
  `,
})
export class StatusCard {
  readonly status = input.required<SystemStatus>();
  readonly latencyMs = input<number | null>(null);
  readonly errorKey = input<string | null>(null);
  readonly retry = output();
}
