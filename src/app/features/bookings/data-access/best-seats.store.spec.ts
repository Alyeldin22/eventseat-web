import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { bestSeatsResult } from '../../../../testing/pricing-fixtures';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { BestSeatsStore } from './best-seats.store';

const BASE = 'http://api.test/api/v1';

describe('BestSeatsStore', () => {
  let store: BestSeatsStore;
  let backend: HttpTestingController;
  const search = () => backend.expectOne((r) => r.url === `${BASE}/events/e1/best-seats`);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        BestSeatsStore,
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(BestSeatsStore);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('keeps the group size within the hold limit', () => {
    store.setQuantity(0);
    expect(store.quantity()).toBe(1);
    store.step(-1);
    expect(store.quantity()).toBe(1);
    store.setQuantity(99);
    expect(store.quantity()).toBe(store.maxQuantity);
  });

  it('sends the category filter and returns the chosen seat ids', () => {
    store.setCategory('VIP');
    store.search('e1');
    expect(store.isLoading()).toBeTrue();
    const req = search();
    expect(req.request.params.get('category')).toBe('VIP');
    req.flush({ success: true, data: bestSeatsResult() });

    expect(store.suggestions().length).toBe(2);
    expect(store.apply(1)).toEqual(['ORC-B-1', 'ORC-B-2']);
    expect(store.applied()).toBe(1);
    expect(store.apply(7)).toEqual([]);
  });

  it('shows an error and still answers the next search', () => {
    store.search('e1');
    search().flush(
      { success: false, error: { code: 'EVENT_NOT_BOOKABLE', message: 'x' } },
      { status: 409, statusText: 'Conflict' },
    );
    expect(store.errorKey()).toBe('errors.EVENT_NOT_BOOKABLE');

    store.search('e1');
    expect(store.errorKey()).toBeNull();
    search().flush({ success: true, data: bestSeatsResult() });
    expect(store.hasSearched()).toBeTrue();
  });

  it('ignores a slower, older answer', () => {
    store.search('e1');
    const first = search();
    store.setQuantity(3);
    store.search('e1');
    expect(first.cancelled).toBeTrue();
    search().flush({ success: true, data: bestSeatsResult({ quantity: 3 }) });
    expect(store.resultQuantity()).toBe(3);
  });
});
