import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest,
} from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { eventSummary } from '../../../../testing/event-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { EventListPage } from './event-list-page';

const BASE = 'http://api.test/api/v1';

describe('EventListPage', () => {
  let fixture: ComponentFixture<EventListPage>;
  let backend: HttpTestingController;
  let router: Router;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EventListPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(EventListPage);
    el = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => backend.verify());

  function expectList(): TestRequest {
    return backend.expectOne((r) => r.url === `${BASE}/events`);
  }

  it('requests events from the query params and renders cards', () => {
    fixture.componentRef.setInput('q', 'jazz');
    fixture.componentRef.setInput('category', 'CONCERT');
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    const req = expectList();
    expect(req.request.params.get('q')).toBe('jazz');
    expect(req.request.params.get('category')).toBe('CONCERT');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({
      success: true,
      data: [eventSummary(), eventSummary({ id: 'e2', title: 'Derby' })],
      meta: { pagination: { page: 2, limit: 12, total: 14, totalPages: 2 } },
    });
    fixture.detectChanges();

    expect(el.querySelectorAll('es-event-card').length).toBe(2);
    expect(el.textContent).toContain('Cairo Jazz Night');
    expect(el.querySelector('[data-testid=result-count]')?.textContent).toContain('14 events');
    expect(el.querySelector('[data-testid=price-from]')?.textContent).toContain('500');
  });

  it('shows the empty state', () => {
    fixture.detectChanges();
    expectList().flush({
      success: true,
      data: [],
      meta: { pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } },
    });
    fixture.detectChanges();

    expect(el.querySelector('[data-testid=empty]')).not.toBeNull();
  });

  it('navigates with the new filter and resets to page 1', () => {
    fixture.componentRef.setInput('page', '3');
    fixture.detectChanges();
    expectList().flush({ success: true, data: [] });
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('[data-testid=category-COMEDY]')?.click();

    expect(router.navigate).toHaveBeenCalledWith([], {
      queryParams: { q: null, category: 'COMEDY', city: null, sort: null, page: null },
    });
  });

  it('shows a translated error with a retry button', () => {
    fixture.detectChanges();
    expectList().flush(
      { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'down' } },
      { status: 503, statusText: 'Unavailable' },
    );
    fixture.detectChanges();

    expect(el.querySelector('[role=alert]')?.textContent).toContain('temporarily unavailable');
    el.querySelector<HTMLButtonElement>('[data-testid=retry]')?.click();
    expectList().flush({ success: true, data: [] });
  });
});
