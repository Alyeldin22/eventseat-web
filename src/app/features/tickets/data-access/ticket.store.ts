import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorKeyOf } from '../../../core/http/api-error';
import { type TicketWithQr } from './ticket.models';
import { TicketsApi } from './tickets.api';

interface TicketState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  ticket: TicketWithQr | null;
  errorKey: string | null;
}

/** One ticket with its QR code. */
@Injectable()
export class TicketStore {
  private readonly api = inject(TicketsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = signal<TicketState>({ status: 'idle', ticket: null, errorKey: null });

  readonly ticket = computed(() => this.state().ticket);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);
  /** Only a VALID ticket gets you in; others keep their QR code greyed out. */
  readonly isUsable = computed(() => this.state().ticket?.status === 'VALID');

  load(id: string): void {
    this.state.set({ status: 'loading', ticket: null, errorKey: null });
    this.api
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ticket) => this.state.set({ status: 'loaded', ticket, errorKey: null }),
        error: (error: unknown) =>
          this.state.set({ status: 'error', ticket: null, errorKey: errorKeyOf(error) }),
      });
  }
}
