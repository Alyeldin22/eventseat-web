import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { type TicketStatus } from '../data-access/ticket.models';

const STYLES: Record<TicketStatus, string> = {
  VALID: 'bg-emerald-100 text-emerald-800',
  CHECKED_IN: 'bg-indigo-100 text-indigo-800',
  VOID: 'bg-slate-200 text-slate-700',
};

@Component({
  selector: 'es-ticket-status-badge',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      *transloco="let t"
      class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
      [class]="style()"
      data-testid="ticket-status"
      >{{ t('tickets.status.' + status()) }}</span
    >
  `,
})
export class TicketStatusBadge {
  readonly status = input.required<TicketStatus>();
  protected readonly style = computed(() => STYLES[this.status()]);
}
