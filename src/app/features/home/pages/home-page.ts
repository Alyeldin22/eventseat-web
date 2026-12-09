import { ChangeDetectionStrategy, Component, inject, type OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { StatusCard } from '../components/status-card';
import { SystemStatusStore } from '../data-access/system-status.store';

const FEATURE_KEYS = ['seatMap', 'holds', 'bestSeats', 'live'] as const;

@Component({
  selector: 'es-home-page',
  imports: [TranslocoDirective, StatusCard, RouterLink],
  providers: [SystemStatusStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t; prefix: 'home'">
      <section class="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div class="text-start">
          <p class="text-sm font-semibold tracking-wide text-indigo-600">
            <ng-container *transloco="let root">{{ root('app.tagline') }}</ng-container>
          </p>
          <h1 class="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {{ t('hero.title') }}
          </h1>
          <p class="mt-4 max-w-2xl text-lg text-slate-600">{{ t('hero.subtitle') }}</p>
          <a
            routerLink="/events"
            class="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            data-testid="browse-events"
            >{{ t('hero.cta') }}</a
          >
        </div>

        <es-status-card
          [status]="store.status()"
          [latencyMs]="store.databaseLatencyMs()"
          [errorKey]="store.errorKey()"
          (retry)="store.refresh()"
        />
      </section>

      <section class="mt-16" aria-labelledby="features-title">
        <h2 id="features-title" class="text-2xl font-semibold">{{ t('features.title') }}</h2>
        <ul class="mt-6 grid gap-4 sm:grid-cols-2">
          @for (key of features; track key) {
            <li class="rounded-2xl border border-slate-200 bg-white p-5 ps-6 shadow-sm">
              <h3 class="font-semibold">{{ t('features.' + key + '.title') }}</h3>
              <p class="mt-1 text-sm text-slate-600">{{ t('features.' + key + '.body') }}</p>
            </li>
          }
        </ul>
      </section>
    </ng-container>
  `,
})
export class HomePage implements OnInit {
  protected readonly store = inject(SystemStatusStore);
  protected readonly features = FEATURE_KEYS;

  ngOnInit(): void {
    this.store.refresh();
  }
}
