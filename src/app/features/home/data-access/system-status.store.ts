import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { ApiError, ClientErrorCode } from '../../../core/http/api-error';
import { SystemStatusApi } from './system-status.api';
import { type ReadinessReport, type SystemStatus } from './system-status.models';

interface SystemStatusState {
  status: SystemStatus;
  report: ReadinessReport | null;
  errorKey: string | null;
}

type ReadinessResult = { ok: true; report: ReadinessReport } | { ok: false; error: unknown };

const initialState: SystemStatusState = { status: 'idle', report: null, errorKey: null };

/**
 * Signal store for the API health card. State is private and only changes
 * through `refresh()`; `switchMap` drops stale responses if the user retries.
 */
@Injectable()
export class SystemStatusStore {
  private readonly api = inject(SystemStatusApi);
  private readonly state = signal<SystemStatusState>(initialState);
  private readonly refreshRequests = new Subject<void>();

  readonly status = computed(() => this.state().status);
  readonly isLoading = computed(() => this.state().status === 'loading');
  readonly databaseLatencyMs = computed(
    () => this.state().report?.checks.database.latencyMs ?? null,
  );
  readonly errorKey = computed(() => this.state().errorKey);

  constructor() {
    this.refreshRequests
      .pipe(
        switchMap(() =>
          this.api.readiness().pipe(
            map((report): ReadinessResult => ({ ok: true, report })),
            catchError((error: unknown) => of<ReadinessResult>({ ok: false, error })),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((result) => this.applyResult(result));
  }

  refresh(): void {
    this.state.update((state) => ({ ...state, status: 'loading', errorKey: null }));
    this.refreshRequests.next();
  }

  private applyResult(result: ReadinessResult): void {
    if (result.ok) {
      this.state.set({ status: 'up', report: result.report, errorKey: null });
      return;
    }
    const errorKey =
      result.error instanceof ApiError
        ? result.error.translationKey
        : `errors.${ClientErrorCode.UNKNOWN_ERROR}`;
    this.state.set({ status: 'down', report: null, errorKey });
  }
}
