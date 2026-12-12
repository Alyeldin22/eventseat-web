import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ticket } from '../../../../testing/ticket-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { MyTicketsPage } from './my-tickets-page';

const BASE = 'http://api.test/api/v1';
const page = (items: unknown[]) => ({
  success: true,
  data: items,
  meta: { pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 } },
});

describe('MyTicketsPage', () => {
  let fixture: ComponentFixture<MyTicketsPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  const render = (event?: string) => {
    fixture = TestBed.createComponent(MyTicketsPage);
    el = fixture.nativeElement as HTMLElement;
    if (event) fixture.componentRef.setInput('event', event);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MyTicketsPage, getTranslocoTestingModule()],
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

  it('lists tickets grouped by event with their seat, code and status', () => {
    render();
    backend
      .expectOne((r) => r.url === `${BASE}/tickets/mine` && !r.params.has('eventId'))
      .flush(
        page([
          ticket(),
          ticket({ id: 't2', status: 'CHECKED_IN', seat: { ...ticket().seat, number: 2 } }),
        ]),
      );
    fixture.detectChanges();

    const groups = el.querySelectorAll('[data-testid=ticket-group]');
    expect(groups.length).toBe(1);
    expect(groups[0]?.textContent).toContain('Cairo Jazz Night');
    expect(groups[0]?.textContent).toContain('ABCDE-12345');
    const statuses = [...el.querySelectorAll('[data-testid=ticket-status]')].map((s) =>
      s.textContent?.trim(),
    );
    expect(statuses).toEqual(['Valid', 'Checked in']);
    expect(el.querySelector('[data-testid=open-ticket]')?.getAttribute('href')).toBe('/tickets/t1');
  });

  it('shows one event’s tickets when opened from a booking, and filters by status', () => {
    render('e1');
    backend
      .expectOne((r) => r.url === `${BASE}/tickets/mine` && r.params.get('eventId') === 'e1')
      .flush(page([ticket()]));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid=clear-event]')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('[data-testid=filter-VOID]')!.click();
    backend
      .expectOne(
        (r) =>
          r.url === `${BASE}/tickets/mine` &&
          r.params.get('status') === 'VOID' &&
          r.params.get('eventId') === 'e1',
      )
      .flush(page([]));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid=empty]')).not.toBeNull();
  });
});
