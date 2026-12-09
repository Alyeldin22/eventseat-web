import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { eventSummary, page } from '../../../../testing/event-fixtures';
import { ApiError } from '../../../core/http/api-error';
import { type Paged } from '../../../core/http/api.types';
import { EventListStore } from './event-list.store';
import { type EventListQuery, type EventSummary } from './event.models';
import { EventsApi } from './events.api';

describe('EventListStore', () => {
  let calls: { query: EventListQuery; response: Subject<Paged<EventSummary>> }[];
  let store: EventListStore;
  let fail = false;

  beforeEach(() => {
    calls = [];
    fail = false;
    const fakeApi: Pick<EventsApi, 'list'> = {
      list: (query) => {
        if (fail) return throwError(() => new ApiError('VALIDATION_ERROR', 'bad', 422));
        const response = new Subject<Paged<EventSummary>>();
        calls.push({ query, response });
        return response.asObservable();
      },
    };
    TestBed.configureTestingModule({
      providers: [EventListStore, { provide: EventsApi, useValue: fakeApi }],
    });
    store = TestBed.inject(EventListStore);
  });

  it('loads a page of events', () => {
    store.load({ q: 'jazz', page: 1 });
    expect(store.isLoading()).toBeTrue();
    expect(calls[0].query).toEqual({ q: 'jazz', page: 1 });

    calls[0].response.next(page([eventSummary()], 1, 3, 30));

    expect(store.isLoading()).toBeFalse();
    expect(store.events().map((e) => e.id)).toEqual(['e1']);
    expect(store.total()).toBe(30);
    expect(store.pagination()?.totalPages).toBe(3);
    expect(store.isEmpty()).toBeFalse();
  });

  it('ignores a slower, older response once a newer query was sent', () => {
    store.load({ q: 'ja' });
    store.load({ q: 'jazz' });

    calls[0].response.next(page([eventSummary({ id: 'stale' })]));
    calls[1].response.next(page([eventSummary({ id: 'fresh' })]));

    expect(store.events().map((e) => e.id)).toEqual(['fresh']);
  });

  it('reports an empty result', () => {
    store.load({});
    calls[0].response.next(page([]));

    expect(store.isEmpty()).toBeTrue();
  });

  it('exposes a translated error and can retry the last query', () => {
    fail = true;
    store.load({ q: 'x' });

    expect(store.errorKey()).toBe('errors.VALIDATION_ERROR');
    expect(store.events()).toEqual([]);

    fail = false;
    store.retry();
    expect(calls[0].query).toEqual({ q: 'x' });
    expect(store.errorKey()).toBeNull();
  });
});
