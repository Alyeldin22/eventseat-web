import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authResponse } from '../../../../testing/auth-fixtures';
import { eventDetails } from '../../../../testing/event-fixtures';
import { priceQuote } from '../../../../testing/pricing-fixtures';
import { type PriceQuote } from '../../pricing/data-access/pricing.models';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { AuthStore } from '../../../core/auth/auth.store';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { EventDetailsPage } from './event-details-page';

const BASE = 'http://api.test/api/v1';

describe('EventDetailsPage', () => {
  let fixture: ComponentFixture<EventDetailsPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  function render(
    details = eventDetails(),
    role?: 'ORGANIZER' | 'ATTENDEE',
    quote: PriceQuote | null = null,
  ): void {
    if (role) {
      // Sign in through the store the same way the app does after login.
      TestBed.inject(AuthStore).login({ email: 'a@b.c', password: 'x' }).subscribe();
      backend
        .expectOne(`${BASE}/auth/login`)
        .flush({ success: true, data: authResponse('t', role) });
    }
    fixture = TestBed.createComponent(EventDetailsPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 'e1');
    fixture.detectChanges();
    backend.expectOne(`${BASE}/events/e1`).flush({ success: true, data: details });
    const pricing = backend.expectOne(`${BASE}/events/e1/pricing`);
    if (quote) pricing.flush({ success: true, data: quote });
    else pricing.flush({ success: false }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EventDetailsPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('renders the event, a price per seat type and the seat map', () => {
    render();

    expect(el.querySelector('[data-testid=event-title]')?.textContent).toContain(
      'Cairo Jazz Night',
    );
    const rows = Array.from(el.querySelectorAll('[data-testid=price-table] tbody tr')).map((row) =>
      row.textContent?.replace(/\s+/g, ' ').trim(),
    );
    // STANDARD and ACCESSIBLE fall back to the standard price
    expect(rows.length).toBe(3);
    expect(rows[0]).toContain('Standard');
    expect(rows[2]).toContain('Accessible');
    expect(rows[2]).toContain('500');
    expect(rows[1]).toContain('1,500');
    expect(el.querySelectorAll('svg circle').length).toBe(4);
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toContain('4 seats');
    expect(el.querySelector('[data-testid=edit-event]')).toBeNull();
  });

  it('shows live prices with the base price, the adjustment and the pricing rule', () => {
    const details = eventDetails();
    details.event.pricing.strategy = {
      type: 'DEMAND',
      steps: [{ occupancy: 0.5, adjustmentBps: 1_000 }],
    };
    render(details, undefined, priceQuote());

    const vip = el.querySelectorAll('[data-testid=price-table] tbody tr')[1]!;
    expect(vip.querySelector('[data-testid=base-price]')?.textContent).toContain('1,500');
    expect(vip.textContent).toContain('1,650');
    expect(vip.querySelector('[data-testid=price-adjustments]')?.textContent).toContain(
      'High demand +10%',
    );
    expect(el.querySelector('[data-testid=pricing-note]')?.textContent).toContain(
      'from 50% of seats taken, up to +10%',
    );
  });

  it('falls back to base prices without a pricing note for fixed prices', () => {
    render();
    expect(el.querySelector('[data-testid=base-price]')).toBeNull();
    expect(el.querySelector('[data-testid=pricing-note]')).toBeNull();
  });

  it('flags cancelled events', () => {
    render(eventDetails({ status: 'CANCELLED' }));
    expect(el.querySelector('[data-testid=cancelled]')).not.toBeNull();
    expect(el.querySelector('[data-testid=book]')).toBeNull();
  });

  it('links to seat selection while the event is on sale', () => {
    render(eventDetails({ startsAt: '2999-01-01T18:00:00.000Z' }));
    expect(el.querySelector('[data-testid=book]')?.getAttribute('href')).toBe('/events/e1/book');
  });

  it('says when a published event has already started', () => {
    render(eventDetails({ startsAt: '2000-01-01T18:00:00.000Z' }));
    expect(el.querySelector('[data-testid=book]')).toBeNull();
    expect(el.querySelector('[data-testid=not-on-sale]')).not.toBeNull();
  });

  it('offers editing to the organizer who owns the event', () => {
    render(eventDetails({ organizerId: 'u1', startsAt: '2999-01-01T18:00:00.000Z' }), 'ORGANIZER');
    expect(el.querySelector('[data-testid=edit-event]')).not.toBeNull();
    // Signed in and on sale: the waitlist panel checks for an entry.
    backend
      .expectOne(`${BASE}/events/e1/waitlist/me`)
      .flush(
        { success: false, error: { code: 'NOT_FOUND', message: 'x' } },
        { status: 404, statusText: 'Not Found' },
      );
  });

  it('offers the waitlist while tickets are on sale', () => {
    render(eventDetails({ startsAt: '2999-01-01T18:00:00.000Z' }));
    expect(el.querySelector('[data-testid=waitlist]')).not.toBeNull();
  });

  it('shows a translated error when the event is missing', () => {
    fixture = TestBed.createComponent(EventDetailsPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 'nope');
    fixture.detectChanges();
    backend
      .expectOne(`${BASE}/events/nope`)
      .flush(
        { success: false, error: { code: 'NOT_FOUND', message: 'x' } },
        { status: 404, statusText: 'Not Found' },
      );
    // The price list was asked for in parallel; it does not matter any more.
    backend.match(`${BASE}/events/nope/pricing`);
    fixture.detectChanges();

    expect(el.querySelector('[role=alert]')?.textContent).toContain('could not find');
  });
});
