import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { SystemStatusApi } from './system-status.api';
import { type ReadinessReport } from './system-status.models';
import { SystemStatusStore } from './system-status.store';

const readyReport: ReadinessReport = {
  status: 'ready',
  checks: { database: { status: 'up', latencyMs: 4 } },
  timestamp: '2026-12-07T10:00:00.000Z',
};

describe('SystemStatusStore', () => {
  let responses: Subject<ReadinessReport>[];
  let store: SystemStatusStore;

  beforeEach(() => {
    responses = [];
    const fakeApi: Pick<SystemStatusApi, 'readiness'> = {
      readiness: () => {
        const response = new Subject<ReadinessReport>();
        responses.push(response);
        return response.asObservable();
      },
    };
    TestBed.configureTestingModule({
      providers: [SystemStatusStore, { provide: SystemStatusApi, useValue: fakeApi }],
    });
    store = TestBed.inject(SystemStatusStore);
  });

  it('starts idle', () => {
    expect(store.status()).toBe('idle');
    expect(store.isLoading()).toBeFalse();
  });

  it('is loading while the request is in flight', () => {
    store.refresh();

    expect(store.status()).toBe('loading');
    expect(store.isLoading()).toBeTrue();
  });

  it('reports up with the database latency', () => {
    store.refresh();
    responses[0].next(readyReport);

    expect(store.status()).toBe('up');
    expect(store.databaseLatencyMs()).toBe(4);
    expect(store.errorKey()).toBeNull();
  });

  it('reports down with the translated error key of an ApiError', () => {
    store.refresh();
    responses[0].error(new ApiError('SERVICE_UNAVAILABLE', 'not ready', 503));

    expect(store.status()).toBe('down');
    expect(store.errorKey()).toBe('errors.SERVICE_UNAVAILABLE');
  });

  it('falls back to UNKNOWN_ERROR for unexpected failures', () => {
    store.refresh();
    responses[0].error(new Error('boom'));

    expect(store.errorKey()).toBe('errors.UNKNOWN_ERROR');
  });

  it('ignores a stale response after a retry', () => {
    store.refresh();
    store.refresh();
    responses[0].next(readyReport);

    expect(store.status()).toBe('loading');

    responses[1].error(new ApiError('NETWORK_ERROR', 'offline', 0));
    expect(store.errorKey()).toBe('errors.NETWORK_ERROR');
  });
});
