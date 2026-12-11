import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { WaitlistStore } from '../data-access/waitlist.store';

/**
 * Join or leave an event's waitlist, see your place in line, and get a link
 * to book when seats are offered to you.
 */
@Component({
  selector: 'es-waitlist-panel',
  imports: [TranslocoDirective, RouterLink, DatePipe],
  providers: [WaitlistStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      *transloco="let t"
      class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      aria-labelledby="waitlist-title"
      data-testid="waitlist"
    >
      <h2 id="waitlist-title" class="text-lg font-semibold">{{ t('waitlist.title') }}</h2>

      @if (!auth.isAuthenticated()) {
        <p class="text-sm text-slate-600">{{ t('waitlist.pitch') }}</p>
        <a
          routerLink="/auth/login"
          [queryParams]="{ returnUrl: returnUrl() }"
          class="inline-block font-semibold text-indigo-700 hover:underline"
          data-testid="waitlist-sign-in"
          >{{ t('waitlist.signIn') }}</a
        >
      } @else if (store.isLoading()) {
        <p class="text-sm text-slate-600" aria-live="polite">{{ t('waitlist.loading') }}</p>
      } @else {
        <div aria-live="polite">
          @if (store.errorKey(); as key) {
            <p class="mb-2 text-sm text-rose-700" role="alert">{{ t(key) }}</p>
          }
          @if (store.justLeft()) {
            <p class="mb-2 text-sm text-slate-600" data-testid="waitlist-left">
              {{ t('waitlist.left') }}
            </p>
          }

          @if (store.entry(); as entry) {
            @if (entry.status === 'OFFERED') {
              <div
                class="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3"
                data-testid="waitlist-offer"
              >
                <p class="text-emerald-900">
                  {{
                    t('waitlist.offered', {
                      time:
                        entry.offerExpiresAt | date: 'shortTime' : undefined : language.current(),
                    })
                  }}
                </p>
                <a
                  [routerLink]="['/events', eventId(), 'book']"
                  class="inline-block rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                  >{{ t('waitlist.chooseSeats') }}</a
                >
              </div>
            } @else {
              <p class="text-slate-800" data-testid="waitlist-position">
                {{ t('waitlist.waiting', { position: entry.position, count: entry.quantity }) }}
              </p>
            }
            <button
              type="button"
              class="mt-2 text-sm font-medium text-rose-700 hover:underline disabled:opacity-50"
              [disabled]="store.busy()"
              data-testid="waitlist-leave"
              (click)="store.leave(eventId())"
            >
              {{ store.busy() ? t('waitlist.leaving') : t('waitlist.leave') }}
            </button>
          } @else {
            <p class="text-sm text-slate-600">{{ t('waitlist.pitch') }}</p>
            <form class="mt-3 space-y-3" (submit)="$event.preventDefault(); store.join(eventId())">
              <div>
                <label for="waitlist-quantity" class="block text-sm font-medium">{{
                  t('waitlist.quantity')
                }}</label>
                <input
                  id="waitlist-quantity"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  [max]="store.maxQuantity"
                  class="mt-1 w-24 rounded-lg border border-slate-300 px-3 py-1.5"
                  [value]="store.quantity()"
                  (change)="store.setQuantity(+$any($event.target).value)"
                  data-testid="waitlist-quantity"
                />
              </div>
              <div class="flex items-start gap-2">
                <input
                  id="waitlist-accessible"
                  type="checkbox"
                  class="mt-1"
                  [checked]="store.accessible()"
                  (change)="store.setAccessible($any($event.target).checked)"
                  aria-describedby="waitlist-accessible-hint"
                  data-testid="waitlist-accessible"
                />
                <label for="waitlist-accessible" class="text-sm">
                  {{ t('waitlist.accessible') }}
                  <span id="waitlist-accessible-hint" class="block text-xs text-slate-500">{{
                    t('waitlist.accessibleHint')
                  }}</span>
                </label>
              </div>
              <button
                type="submit"
                class="rounded-lg border border-indigo-600 px-4 py-2 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                [disabled]="store.busy()"
                data-testid="waitlist-join"
              >
                {{ store.busy() ? t('waitlist.joining') : t('waitlist.join') }}
              </button>
            </form>
          }
        </div>
      }
    </section>
  `,
})
export class WaitlistPanel {
  readonly eventId = input.required<string>();

  protected readonly store = inject(WaitlistStore);
  protected readonly auth = inject(AuthStore);
  protected readonly language = inject(LanguageService);

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) this.store.load(this.eventId());
    });
  }

  protected returnUrl(): string {
    return `/events/${this.eventId()}`;
  }
}
