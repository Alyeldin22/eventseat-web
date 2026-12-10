import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { interval } from 'rxjs';
import { LanguageService } from '../../../core/i18n/language.service';
import { ServerClock } from '../../../core/time/server-clock';
import { formatCountdown } from '../../../shared/format/countdown';

const LAST_MINUTE_MS = 60_000;

/**
 * Countdown to the end of a seat hold, measured on the server's clock.
 * `role="timer"` is not announced on every tick; screen readers get one
 * polite message when the last minute starts. Emits `expired` once.
 */
@Component({
  selector: 'es-hold-timer',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="flex items-center gap-3">
      <span class="text-sm text-slate-600">{{ t('bookings.checkout.heldFor') }}</span>
      <span
        role="timer"
        [attr.aria-label]="t('bookings.checkout.timerLabel')"
        class="rounded-lg px-2.5 py-1 font-mono text-xl font-bold tabular-nums"
        [class]="lastMinute() ? 'bg-rose-100 text-rose-800' : 'bg-indigo-50 text-indigo-800'"
        data-testid="countdown"
        >{{ label() }}</span
      >
      <span class="sr-only" aria-live="polite">
        @if (lastMinute()) {
          {{ t('bookings.checkout.lastMinute') }}
        }
      </span>
    </div>
  `,
})
export class HoldTimer {
  /** ISO end of the hold. */
  readonly expiresAt = input.required<string>();
  readonly expired = output<void>();

  private readonly clock = inject(ServerClock);
  private readonly language = inject(LanguageService);
  private readonly now = signal(this.clock.now());
  private firedFor: string | null = null;

  protected readonly remainingMs = computed(() =>
    Math.max(0, Date.parse(this.expiresAt()) - this.now()),
  );
  protected readonly label = computed(() =>
    formatCountdown(this.remainingMs(), this.language.current()),
  );
  protected readonly lastMinute = computed(
    () => this.remainingMs() > 0 && this.remainingMs() <= LAST_MINUTE_MS,
  );

  constructor() {
    interval(1_000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.now.set(this.clock.now()));

    effect(() => {
      const expiresAt = this.expiresAt();
      if (this.remainingMs() === 0 && this.firedFor !== expiresAt) {
        this.firedFor = expiresAt;
        this.expired.emit();
      }
    });
  }
}
