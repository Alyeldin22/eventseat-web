import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { booking } from '../../../../testing/booking-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { MyBookingsPage } from './my-bookings-page';

const BASE = 'http://api.test/api/v1';
const page = (items: unknown[]) => ({
  success: true,
  data: items,
  meta: { pagination: { page: 1, limit: 10, total: items.length, totalPages: 1 } },
});

describe('MyBookingsPage', () => {
  let fixture: ComponentFixture<MyBookingsPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MyBookingsPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MyBookingsPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('lists bookings with their status and links to each', () => {
    backend
      .expectOne((r) => r.url === `${BASE}/bookings/mine` && !r.params.has('status'))
      .flush(page([booking(), booking({ id: 'b2', status: 'CONFIRMED' })]));
    fixture.detectChanges();

    const items = el.querySelectorAll('[data-testid=bookings] li');
    expect(items.length).toBe(2);
    expect(items[0]?.textContent).toContain('Cairo Jazz Night');
    expect(items[0]?.textContent).toContain('2 seats');
    expect(items[1]?.querySelector('[data-testid=booking-status]')?.textContent?.trim()).toBe(
      'Confirmed',
    );
    expect(items[1]?.querySelector('a')?.getAttribute('href')).toBe('/bookings/b2');
  });

  it('filters by status and shows an empty state', () => {
    backend.expectOne((r) => r.url === `${BASE}/bookings/mine`).flush(page([booking()]));
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('[data-testid=filter-EXPIRED]')!.click();
    fixture.detectChanges();
    const req = backend.expectOne((r) => r.url === `${BASE}/bookings/mine`);
    expect(req.request.params.get('status')).toBe('EXPIRED');
    req.flush(page([]));
    fixture.detectChanges();

    expect(el.querySelector('[data-testid=filter-EXPIRED]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(el.querySelector('[data-testid=empty]')?.textContent).toContain('no bookings');
  });
});
