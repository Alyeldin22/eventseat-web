import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { eventSummary, page } from '../../../../testing/event-fixtures';
import { ApiError } from '../../../core/http/api-error';
import { type Paged } from '../../../core/http/api.types';
import { type EventSummary, type MyEventsQuery } from '../../events/data-access/event.models';
import { EventsApi } from '../../events/data-access/events.api';
import { ORGANIZER_PAGE_SIZE, OrganizerEventsStore } from './organizer-events.store';

describe('OrganizerEventsStore', () => {
  let queries: MyEventsQuery[];
  let responses: Subject<Paged<EventSummary>>[];
  let publish: jasmine.Spy;
  let store: OrganizerEventsStore;

  beforeEach(() => {
    queries = [];
    responses = [];
    publish = jasmine.createSpy('publish').and.returnValue(of(eventSummary()));
    const fakeApi: Partial<EventsApi> = {
      mine: (query = {}) => {
        queries.push(query);
        const response = new Subject<Paged<EventSummary>>();
        responses.push(response);
        return response.asObservable();
      },
      publish,
      cancel: () => throwError(() => new ApiError('INVALID_STATUS_TRANSITION', 'no', 409)),
      remove: () => of(undefined),
    };
    TestBed.configureTestingModule({
      providers: [OrganizerEventsStore, { provide: EventsApi, useValue: fakeApi }],
    });
    store = TestBed.inject(OrganizerEventsStore);
  });

  it('loads every status by default and filters on request', () => {
    store.load();
    expect(queries[0]).toEqual({ page: 1, limit: ORGANIZER_PAGE_SIZE });

    store.load('DRAFT');
    expect(queries[1]).toEqual({ statuses: ['DRAFT'], page: 1, limit: ORGANIZER_PAGE_SIZE });
    expect(store.filter()).toBe('DRAFT');

    responses[1].next(page([eventSummary({ status: 'DRAFT' })]));
    expect(store.events().length).toBe(1);
  });

  it('publishes, shows a notice and reloads the current page', () => {
    store.load(null, 2);
    responses[0].next(page([eventSummary()], 2, 2));

    store.publish('e1');

    expect(publish).toHaveBeenCalledWith('e1');
    expect(store.noticeKey()).toBe('organizer.done.published');
    expect(store.busyId()).toBeNull();
    expect(queries[1]).toEqual({ page: 2, limit: ORGANIZER_PAGE_SIZE });
  });

  it('shows a translated error when an action is refused', () => {
    store.load();
    responses[0].next(page([eventSummary()]));

    store.cancel('e1');

    expect(store.errorKey()).toBe('errors.INVALID_STATUS_TRANSITION');
    expect(store.noticeKey()).toBeNull();
    expect(queries.length).toBe(1);
  });

  it('reports an empty list', () => {
    store.load();
    responses[0].next(page([]));
    expect(store.isEmpty()).toBeTrue();
  });
});
