import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { bestSeatsResult, priceQuote, waitlistEntry } from '../../../../testing/pricing-fixtures';
import { API_BASE_URL } from '../../../core/config/api.config';
import { BookingsApi } from '../../bookings/data-access/bookings.api';
import { WaitlistApi } from '../../waitlist/data-access/waitlist.api';
import { PricingApi } from './pricing.api';

const BASE = 'http://api.test/api/v1';

describe('pricing, best seats and waitlist clients', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('reads the live price list', () => {
    let quote: unknown;
    TestBed.inject(PricingApi)
      .quote('e/1')
      .subscribe((value) => (quote = value));
    backend.expectOne(`${BASE}/events/e%2F1/pricing`).flush({ success: true, data: priceQuote() });
    expect(quote).toEqual(priceQuote());
  });

  it('asks for best seats with the group size and optional filters', () => {
    const api = TestBed.inject(BookingsApi);
    api.bestSeats('e1', { quantity: 3 }).subscribe();
    const plain = backend.expectOne((req) => req.url === `${BASE}/events/e1/best-seats`);
    expect(plain.request.params.keys()).toEqual(['quantity']);
    expect(plain.request.params.get('quantity')).toBe('3');
    plain.flush({ success: true, data: bestSeatsResult() });

    api
      .bestSeats('e1', { quantity: 2, categories: ['VIP', 'PREMIUM'], maxPrice: 0, limit: 5 })
      .subscribe();
    const filtered = backend.expectOne((req) => req.url === `${BASE}/events/e1/best-seats`);
    expect(filtered.request.params.get('category')).toBe('VIP,PREMIUM');
    expect(filtered.request.params.get('maxPrice')).toBe('0');
    expect(filtered.request.params.get('limit')).toBe('5');
    filtered.flush({ success: true, data: bestSeatsResult() });
  });

  it('joins, reads, leaves and lists the waitlist', () => {
    const api = TestBed.inject(WaitlistApi);
    let left: unknown;

    api.join('e1', { quantity: 2, accessible: true }).subscribe();
    const join = backend.expectOne(`${BASE}/events/e1/waitlist`);
    expect(join.request.method).toBe('POST');
    expect(join.request.body).toEqual({ quantity: 2, accessible: true });
    join.flush({ success: true, data: waitlistEntry() });

    api.mine('e1').subscribe();
    backend
      .expectOne(`${BASE}/events/e1/waitlist/me`)
      .flush({ success: true, data: waitlistEntry() });

    api.leave('e1').subscribe((value) => (left = value));
    const leave = backend.expectOne(`${BASE}/events/e1/waitlist/me`);
    expect(leave.request.method).toBe('DELETE');
    leave.flush({ success: true, data: waitlistEntry({ status: 'LEFT', position: null }) });
    expect(left).toEqual(waitlistEntry({ status: 'LEFT', position: null }));

    api.queue('e1').subscribe();
    const queue = backend.expectOne(`${BASE}/events/e1/waitlist`);
    expect(queue.request.method).toBe('GET');
    queue.flush({ success: true, data: [waitlistEntry()] });
  });
});
