import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { eventDetails } from '../../../../testing/event-fixtures';
import { bestSeatsResult, priceQuote } from '../../../../testing/pricing-fixtures';
import { type PriceQuote } from '../../pricing/data-access/pricing.models';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { SEAT_POLL_INTERVAL_MS } from '../data-access/seat-selection.store';
import { SeatSelectionPage } from './seat-selection-page';

const BASE = 'http://api.test/api/v1';
const SERVER_TIME = '2026-12-09T10:00:00.000Z';

describe('SeatSelectionPage', () => {
  let fixture: ComponentFixture<SeatSelectionPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;
  let navigate: jasmine.Spy;

  const q = (selector: string) => el.querySelector<HTMLElement>(selector);
  const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const clickSeat = (id: string) => {
    q(`[data-seat-id="${id}"]`)!.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
  };
  const seats = (held: string[] = [], sold: string[] = []) => ({
    success: true,
    data: { eventId: 'e1', held, sold, mine: [] },
    meta: { serverTime: SERVER_TIME },
  });

  /** Answers the live price list, or fails it so base prices are used. */
  const flushQuote = (quote: PriceQuote | null) => {
    const req = backend.expectOne(`${BASE}/events/e1/pricing`);
    if (quote) req.flush({ success: true, data: quote });
    else req.flush({ success: false }, { status: 503, statusText: 'Unavailable' });
  };

  function render(
    details = eventDetails(),
    sold = ['ORC-A-1'],
    quote: PriceQuote | null = null,
  ): void {
    fixture = TestBed.createComponent(SeatSelectionPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 'e1');
    fixture.detectChanges();
    backend.expectOne(`${BASE}/events/e1`).flush({ success: true, data: details });
    backend.expectOne(`${BASE}/events/e1/seats`).flush(seats([], sold));
    flushQuote(quote);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SeatSelectionPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        { provide: SEAT_POLL_INTERVAL_MS, useValue: 0 },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  afterEach(() => backend.verify());

  it('shows live availability, sums the picked seats and holds them', () => {
    render();
    expect(text('[data-testid=picker-event]')).toContain('Cairo Jazz Night');
    expect(q('[data-seat-id="ORC-A-1"]')?.getAttribute('data-state')).toBe('sold');
    expect(
      el.querySelector<HTMLButtonElement>('[data-testid=hold]')?.hasAttribute('disabled'),
    ).toBeTrue();

    clickSeat('ORC-A-1'); // sold: ignored
    clickSeat('ORC-A-2');
    clickSeat('ORC-B-2');

    expect(el.querySelectorAll('[data-testid=selected-seats] li').length).toBe(2);
    expect(text('[data-testid=selected-seats]')).toContain('Orchestra · Row A · Seat 2');
    expect(text('[data-testid=total]')).toContain('2,000');
    expect(text('[data-testid=selection-count]')).toBe('2 of 10 seats selected');

    q('[data-testid=hold]')!.click();
    const req = backend.expectOne(`${BASE}/bookings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ eventId: 'e1', seatIds: ['ORC-A-2', 'ORC-B-2'] });
    req.flush({ success: true, data: { id: 'b1' }, meta: { serverTime: SERVER_TIME } });

    expect(navigate).toHaveBeenCalledWith(['/bookings', 'b1']);
  });

  it('drops seats someone else just took and refreshes the map', () => {
    render();
    clickSeat('ORC-A-2');
    clickSeat('ORC-B-2');
    q('[data-testid=hold]')!.click();

    backend.expectOne(`${BASE}/bookings`).flush(
      {
        success: false,
        error: { code: 'SEATS_UNAVAILABLE', message: 'x', details: { seatIds: ['ORC-B-2'] } },
      },
      { status: 409, statusText: 'Conflict' },
    );
    backend.expectOne(`${BASE}/events/e1/seats`).flush(seats(['ORC-B-2'], ['ORC-A-1']));
    flushQuote(null);
    fixture.detectChanges();

    expect(text('[data-testid=taken]')).toContain('ORC-B-2');
    expect(el.querySelectorAll('[data-testid=selected-seats] li').length).toBe(1);
    expect(q('[data-seat-id="ORC-B-2"]')?.getAttribute('data-state')).toBe('held');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('points to the running hold instead of creating a second one', () => {
    render();
    clickSeat('ORC-A-2');
    q('[data-testid=hold]')!.click();
    backend.expectOne(`${BASE}/bookings`).flush(
      {
        success: false,
        error: { code: 'HOLD_ALREADY_ACTIVE', message: 'x', details: { bookingId: 'b9' } },
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(q('[data-testid=continue-hold]')?.getAttribute('href')).toBe('/bookings/b9');
  });

  it('charges live prices and explains the difference from the base price', () => {
    render(eventDetails(), ['ORC-A-1'], priceQuote());
    clickSeat('ORC-A-2');
    clickSeat('ORC-B-2');

    // Fixture prices: STANDARD 500 + VIP 1,500 base; demand pricing adds 10 %.
    expect(text('[data-testid=total]')).toContain('2,200');
    expect(text('[data-testid=breakdown]')).toContain('Base price');
    expect(text('[data-testid=breakdown]')).toContain('2,000');
    expect(text('[data-testid=breakdown]')).toContain('Demand surcharge');
    expect(text('[data-testid=breakdown]')).toContain('High demand +10%');
  });

  it('finds the best seats for a group and puts them on the map', () => {
    render(eventDetails(), []);
    q('[data-testid=quantity-up]')!.click(); // 3
    q('[data-testid=quantity-down]')!.click(); // back to 2
    fixture.detectChanges();
    q('[data-testid=find]')!.click();
    fixture.detectChanges();

    const req = backend.expectOne((r) => r.url === `${BASE}/events/e1/best-seats`);
    expect(req.request.params.get('quantity')).toBe('2');
    expect(req.request.params.get('limit')).toBe('3');
    req.flush({ success: true, data: bestSeatsResult() });
    fixture.detectChanges();

    expect(el.querySelectorAll('[data-testid=suggestions] > li').length).toBe(2);
    expect(text('[data-testid=suggestions]')).toContain('Orchestra · Row A · Seats 1–2');
    expect(text('[data-testid=suggestions]')).toContain('Centre of the row');

    q('[data-testid=apply-1]')!.click();
    fixture.detectChanges();
    expect(q('[data-testid=apply-1]')?.getAttribute('aria-pressed')).toBe('true');
    expect(q('[data-seat-id="ORC-B-1"]')?.getAttribute('data-state')).toBe('selected');
    expect(q('[data-seat-id="ORC-B-2"]')?.getAttribute('data-state')).toBe('selected');
    expect(el.querySelectorAll('[data-testid=selected-seats] li').length).toBe(2);
  });

  it('says so when no group of seats fits', () => {
    render();
    q('[data-testid=find]')!.click();
    backend
      .expectOne((r) => r.url === `${BASE}/events/e1/best-seats`)
      .flush({ success: true, data: bestSeatsResult({ suggestions: [] }) });
    fixture.detectChanges();
    expect(text('[data-testid=no-suggestions]')).toContain('No 2 seats are free side by side');
  });

  it('does not offer holds for events that are not on sale', () => {
    render(eventDetails({ status: 'CANCELLED' }), []);
    clickSeat('ORC-A-2');

    expect(q('[data-testid=not-on-sale]')).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('[data-testid=hold]')?.disabled).toBeTrue();
  });
});
