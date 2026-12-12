import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { QrScanner } from '../components/qr-scanner';
import { type ScanOutcome } from '../data-access/check-in.models';
import { CheckInStore } from '../data-access/check-in.store';

/** Detail values that are instants; shown as local times in the message. */
const TIME_PARAMS = new Set(['checkedInAt', 'voidedAt', 'opensAt', 'closesAt', 'startsAt']);

@Component({
  selector: 'es-check-in-page',
  imports: [TranslocoDirective, RouterLink, DatePipe, DecimalPipe, QrScanner],
  providers: [CheckInStore, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-5xl space-y-6">
      <a
        routerLink="/organizer"
        class="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline"
      >
        <span aria-hidden="true" class="inline-block rtl:rotate-180">←</span>
        {{ t('checkIn.back') }}
      </a>

      <header class="space-y-1">
        <h1 class="text-2xl font-bold tracking-tight">{{ t('checkIn.title') }}</h1>
        @if (store.event(); as d) {
          <p class="text-slate-600" data-testid="check-in-event">
            {{ d.event.title }} ·
            {{ d.event.startsAt | date: 'medium' : undefined : language.current() }} ·
            {{ d.venue.name }}
          </p>
        }
      </header>

      @if (store.isLoading()) {
        <p class="text-slate-600" aria-live="polite">{{ t('checkIn.loading') }}</p>
      }
      @if (store.errorKey(); as key) {
        <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700" role="alert">
          {{ t(key) }}
        </p>
      }

      @if (store.summary(); as s) {
        <div class="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div class="space-y-4">
            <form
              class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              (submit)="$event.preventDefault(); submit(codeInput)"
            >
              <label for="ticket-code" class="block text-sm font-medium text-slate-700">
                {{ t('checkIn.codeLabel') }}
              </label>
              <div class="flex gap-2">
                <input
                  #codeInput
                  id="ticket-code"
                  type="text"
                  dir="ltr"
                  autocomplete="off"
                  autocapitalize="characters"
                  spellcheck="false"
                  class="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono tracking-wider"
                  [attr.placeholder]="t('checkIn.codePlaceholder')"
                  aria-describedby="ticket-code-hint"
                  data-testid="code-input"
                />
                <button
                  type="submit"
                  class="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  [disabled]="store.submitting()"
                  data-testid="check-in"
                >
                  {{ store.submitting() ? t('checkIn.checking') : t('checkIn.submit') }}
                </button>
              </div>
              <p id="ticket-code-hint" class="text-xs text-slate-500">
                {{ t('checkIn.codeHint') }}
              </p>
            </form>

            <div aria-live="assertive" data-testid="outcome">
              @if (store.last(); as last) {
                @if (last.kind === 'admitted') {
                  <div
                    class="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 text-emerald-900"
                    data-testid="admitted"
                  >
                    <p class="text-2xl font-bold">✓ {{ t('checkIn.admitted') }}</p>
                    <p class="mt-1">
                      {{
                        t('bookings.seatName', {
                          section: t('venues.sections.' + last.ticket.seat.sectionKind, {
                            index: last.ticket.seat.sectionIndex,
                          }),
                          row: last.ticket.seat.row,
                          number: last.ticket.seat.number,
                        })
                      }}
                      · {{ t('venues.seatCategories.' + last.ticket.seat.category) }}
                    </p>
                  </div>
                } @else {
                  <div
                    class="rounded-2xl border-2 border-rose-500 bg-rose-50 p-5 text-rose-900"
                    data-testid="rejected"
                  >
                    <p class="text-2xl font-bold">✕ {{ t('checkIn.rejectedTitle') }}</p>
                    <p class="mt-1" data-testid="rejection-reason">
                      {{ t(last.messageKey, localParams(last)) }}
                    </p>
                  </div>
                }
              }
            </div>

            @if (store.history().length > 1) {
              <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 class="mb-3 text-sm font-semibold text-slate-700">{{ t('checkIn.recent') }}</h2>
                <ol class="space-y-2 text-sm" data-testid="history">
                  @for (scan of store.history().slice(1); track scan.at + scan.code) {
                    <li class="flex items-center justify-between gap-3">
                      <span class="truncate font-mono text-xs text-slate-500" dir="ltr">{{
                        scan.kind === 'admitted' ? scan.ticket.shortCode : scan.code
                      }}</span>
                      <span
                        class="rounded-full px-2 py-0.5 text-xs font-semibold"
                        [class]="
                          scan.kind === 'admitted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        "
                        >{{
                          scan.kind === 'admitted'
                            ? t('checkIn.admitted')
                            : t('checkIn.rejectedTitle')
                        }}</span
                      >
                    </li>
                  }
                </ol>
              </section>
            }
          </div>

          <aside class="space-y-4">
            <section
              class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              [attr.aria-label]="t('checkIn.totals')"
            >
              <h2 class="text-sm font-semibold text-slate-700">{{ t('checkIn.totals') }}</h2>
              <p class="text-3xl font-bold" data-testid="checked-in-count">
                {{ s.checkedIn | number: '1.0-0' : language.current() }}
                <span class="text-base font-medium text-slate-500">
                  / {{ s.issued | number: '1.0-0' : language.current() }}
                </span>
              </p>
              <div
                class="h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                [attr.aria-valuenow]="store.percent()"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-label]="t('checkIn.progress')"
              >
                <div class="h-full bg-emerald-500" [style.width.%]="store.percent()"></div>
              </div>
              <dl class="grid grid-cols-2 gap-2 text-sm">
                <dt class="text-slate-500">{{ t('checkIn.remaining') }}</dt>
                <dd class="text-end font-medium" data-testid="remaining">
                  {{ s.remaining | number: '1.0-0' : language.current() }}
                </dd>
                <dt class="text-slate-500">{{ t('checkIn.voided') }}</dt>
                <dd class="text-end font-medium">
                  {{ s.voided | number: '1.0-0' : language.current() }}
                </dd>
              </dl>
              <p class="text-xs text-slate-500">
                {{
                  t('checkIn.window', {
                    opens: (s.opensAt | date: 'short' : undefined : language.current()),
                    closes: (s.closesAt | date: 'short' : undefined : language.current()),
                  })
                }}
              </p>
            </section>

            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 class="mb-3 text-sm font-semibold text-slate-700">
                {{ t('checkIn.camera.title') }}
              </h2>
              <es-qr-scanner (scanned)="store.scan($event)" />
            </section>
          </aside>
        </div>
      }
    </section>
  `,
})
export class CheckInPage {
  /** Event id route param, bound by the router. */
  readonly id = input.required<string>();

  protected readonly store = inject(CheckInStore);
  protected readonly language = inject(LanguageService);
  private readonly datePipe = inject(DatePipe);
  private readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');

  constructor() {
    effect(() => this.store.load(this.id()));
    // Keep the field focused after each scan so a hardware scanner can fire the next code.
    effect(() => {
      this.store.history();
      if (!this.store.submitting()) this.codeInput()?.nativeElement.focus();
    });
  }

  protected submit(input: HTMLInputElement): void {
    this.store.scan(input.value);
    input.value = '';
  }

  /** Rejection details with instants turned into local times. */
  protected localParams(
    outcome: Extract<ScanOutcome, { kind: 'rejected' }>,
  ): Record<string, string> {
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(outcome.params)) {
      params[key] = TIME_PARAMS.has(key)
        ? (this.datePipe.transform(value, 'short', undefined, this.language.current()) ?? value)
        : value;
    }
    return params;
  }
}
