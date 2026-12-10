import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { type BookingStatus } from '../data-access/booking.models';

const STYLES: Record<BookingStatus, string> = {
  HELD: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-slate-200 text-slate-700',
  EXPIRED: 'bg-rose-100 text-rose-800',
};

@Component({
  selector: 'es-booking-status-badge',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      *transloco="let t"
      class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
      [class]="style()"
      data-testid="booking-status"
      >{{ t('bookings.status.' + status()) }}</span
    >
  `,
})
export class BookingStatusBadge {
  readonly status = input.required<BookingStatus>();
  protected readonly style = computed(() => STYLES[this.status()]);
}
