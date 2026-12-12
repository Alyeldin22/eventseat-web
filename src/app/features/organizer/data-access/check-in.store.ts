import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { errorKeyOf } from '../../../core/http/api-error';
import { type EventDetails } from '../../events/data-access/event.models';
import { EventsApi } from '../../events/data-access/events.api';
import { CheckInApi } from './check-in.api';
import {
  attendancePercent,
  type CheckInSummary,
  describeRejection,
  type ScanOutcome,
} from './check-in.models';

/** How many recent scans the door screen keeps. */
export const SCAN_HISTORY_SIZE = 8;
/** A camera keeps seeing the same QR code; repeats inside this window are ignored. */
export const DUPLICATE_SCAN_WINDOW_MS = 3_000;

interface CheckInState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  event: EventDetails | null;
  summary: CheckInSummary | null;
  submitting: boolean;
  history: ScanOutcome[];
  errorKey: string | null;
}

/** The door: one event's check-in totals and the outcome of each scan. */
@Injectable()
export class CheckInStore {
  private readonly api = inject(CheckInApi);
  private readonly eventsApi = inject(EventsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = signal<CheckInState>({
    status: 'idle',
    event: null,
    summary: null,
    submitting: false,
    history: [],
    errorKey: null,
  });
  private eventId: string | null = null;
  /** Injectable for tests. */
  now: () => number = () => Date.now();

  readonly event = computed(() => this.state().event);
  readonly summary = computed(() => this.state().summary);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly errorKey = computed(() => this.state().errorKey);
  readonly submitting = computed(() => this.state().submitting);
  readonly history = computed(() => this.state().history);
  readonly last = computed(() => this.state().history[0] ?? null);
  readonly percent = computed(() => attendancePercent(this.state().summary));

  load(eventId: string): void {
    this.eventId = eventId;
    this.state.update((s) => ({ ...s, status: 'loading', errorKey: null }));
    this.eventsApi
      .details(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => this.state.update((s) => ({ ...s, event })),
        error: () => undefined, // The title is a nicety; the totals decide whether the page works.
      });
    this.api
      .summary(eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => this.state.update((s) => ({ ...s, status: 'ready', summary })),
        error: (error: unknown) =>
          this.state.update((s) => ({ ...s, status: 'error', errorKey: errorKeyOf(error) })),
      });
  }

  /**
   * Checks one code in. Ignores empty input, a scan while the previous one is
   * still in flight, and the same code again within a few seconds (a camera
   * sees the same QR code many times per second).
   */
  scan(raw: string): void {
    const code = raw.trim();
    const eventId = this.eventId;
    if (!code || !eventId || this.state().submitting) return;
    const last = this.state().history[0];
    if (last && last.code === code && this.now() - last.at < DUPLICATE_SCAN_WINDOW_MS) return;

    this.state.update((s) => ({ ...s, submitting: true }));
    this.api
      .checkIn(eventId, code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ ticket, summary }) =>
          this.record({ kind: 'admitted', code, ticket, at: this.now() }, summary),
        error: (error: unknown) =>
          this.record({ kind: 'rejected', code, ...describeRejection(error), at: this.now() }),
      });
  }

  private record(outcome: ScanOutcome, summary?: CheckInSummary): void {
    this.state.update((s) => ({
      ...s,
      submitting: false,
      summary: summary ?? s.summary,
      history: [outcome, ...s.history].slice(0, SCAN_HISTORY_SIZE),
    }));
  }
}
