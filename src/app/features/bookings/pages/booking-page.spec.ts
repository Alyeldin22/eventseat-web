import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { booking } from '../../../../testing/booking-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { CONFIRM } from '../../../core/ui/confirm';
import { type Booking } from '../data-access/booking.models';
import { BookingPage } from './booking-page';

const BASE = 'http://api.test/api/v1';

describe('BookingPage', () => {
  let fixture: ComponentFixture<BookingPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;
  let confirmAnswer: boolean;

  const q = (selector: string) => el.querySelector<HTMLElement>(selector);
  const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const ok = (data: Booking, serverTime = '2026-12-09T10:02:00.000Z') => ({
    success: true,
    data,
    meta: { serverTime },
  });

  function render(data = booking()): void {
    fixture = TestBed.createComponent(BookingPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 'b1');
    fixture.detectChanges();
    backend.expectOne(`${BASE}/bookings/b1`).flush(ok(data));
    fixture.detectChanges();
  }

  beforeEach(() => {
    confirmAnswer = true;
    TestBed.configureTestingModule({
      imports: [BookingPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        { provide: CONFIRM, useValue: () => confirmAnswer },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('checks out a held booking against the server clock', () => {
    render();

    expect(text('h1')).toBe('Checkout');
    // Held until 10:10 and the server says it is 10:02.
    expect(text('[data-testid=countdown]')).toBe('08:00');
    expect(text('[data-testid=booking-seats] tbody')).toContain('Orchestra · Row A · Seat 2');
    expect(text('[data-testid=booking-total]')).toContain('2,000');

    q('[data-testid=confirm]')!.click();
    fixture.detectChanges();
    expect(text('[data-testid=confirm]')).toBe('Confirming…');
    backend
      .expectOne({ method: 'POST', url: `${BASE}/bookings/b1/confirm` })
      .flush(ok(booking({ status: 'CONFIRMED', actions: ['cancel'] })));
    fixture.detectChanges();

    expect(q('[data-testid=confirmed]')).not.toBeNull();
    expect(q('[data-testid=view-tickets]')?.getAttribute('href')).toBe('/tickets?event=e1');
    expect(q('[data-testid=confirm]')).toBeNull();
    expect(q('[data-testid=countdown]')).toBeNull();
    expect(text('[data-testid=booking-status]')).toBe('Confirmed');
    expect(text('[data-testid=cancel]')).toBe('Cancel booking');
  });

  it('shows the base price next to a seat priced by a pricing rule', () => {
    const held = booking();
    held.seats[0] = { ...held.seats[0]!, basePrice: 150_000, price: 120_000 };
    render(held);
    const base = el.querySelectorAll('[data-testid=seat-base-price]');
    expect(base.length).toBe(1);
    expect(base[0]?.textContent).toContain('1,500');
  });

  it('shows the expired state when the hold ran out before checkout', () => {
    render();
    q('[data-testid=confirm]')!.click();
    backend
      .expectOne(`${BASE}/bookings/b1/confirm`)
      .flush(
        { success: false, error: { code: 'BOOKING_EXPIRED', message: 'x' } },
        { status: 409, statusText: 'Conflict' },
      );
    backend
      .expectOne(`${BASE}/bookings/b1`)
      .flush(ok(booking({ status: 'EXPIRED', actions: [] }), '2026-12-09T10:11:00.000Z'));
    fixture.detectChanges();

    expect(text('[data-testid=booking-error]')).toContain('hold has expired');
    expect(q('[data-testid=expired] a')?.getAttribute('href')).toBe('/events/e1/book');
    expect(q('[data-testid=confirm]')).toBeNull();
  });

  it('releases the seats only after the user confirms', () => {
    render();

    confirmAnswer = false;
    q('[data-testid=cancel]')!.click();
    backend.expectNone(`${BASE}/bookings/b1/cancel`);

    confirmAnswer = true;
    q('[data-testid=cancel]')!.click();
    backend
      .expectOne(`${BASE}/bookings/b1/cancel`)
      .flush(ok(booking({ status: 'CANCELLED', actions: [] })));
    fixture.detectChanges();

    expect(text('[data-testid=booking-status]')).toBe('Cancelled');
    expect(q('[data-testid=cancel]')).toBeNull();
  });

  it('shows a translated error for bookings that are not yours', () => {
    fixture = TestBed.createComponent(BookingPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 'b1');
    fixture.detectChanges();
    backend
      .expectOne(`${BASE}/bookings/b1`)
      .flush(
        { success: false, error: { code: 'NOT_FOUND', message: 'x' } },
        { status: 404, statusText: 'Not Found' },
      );
    fixture.detectChanges();

    expect(text('[data-testid=booking-error]')).toContain('could not find');
  });
});
