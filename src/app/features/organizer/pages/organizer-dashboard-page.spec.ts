import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { eventSummary } from '../../../../testing/event-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { CONFIRM } from '../../../core/ui/confirm';
import { OrganizerDashboardPage } from './organizer-dashboard-page';

const BASE = 'http://api.test/api/v1';

describe('OrganizerDashboardPage', () => {
  let fixture: ComponentFixture<OrganizerDashboardPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;
  let confirmAnswer: boolean;
  let confirmMessages: string[];

  const events = [
    eventSummary({ id: 'd1', title: 'Draft Show', status: 'DRAFT' }),
    eventSummary({ id: 'p1', title: 'Live Show', status: 'PUBLISHED' }),
  ];

  function flushMine(data = events): void {
    backend
      .expectOne((r) => r.url === `${BASE}/events/mine`)
      .flush({
        success: true,
        data,
        meta: { pagination: { page: 1, limit: 10, total: data.length, totalPages: 1 } },
      });
    fixture.detectChanges();
  }

  const click = (testId: string) =>
    el.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)?.click();

  beforeEach(() => {
    confirmAnswer = true;
    confirmMessages = [];
    TestBed.configureTestingModule({
      imports: [OrganizerDashboardPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        {
          provide: CONFIRM,
          useValue: (message: string) => {
            confirmMessages.push(message);
            return confirmAnswer;
          },
        },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(OrganizerDashboardPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('lists the organizer events with status-specific actions', () => {
    flushMine();

    expect(el.querySelector('[data-testid=row-d1]')?.textContent).toContain('Draft');
    expect(el.querySelector('[data-testid=publish-d1]')).not.toBeNull();
    expect(el.querySelector('[data-testid=delete-d1]')).not.toBeNull();
    expect(el.querySelector('[data-testid=cancel-d1]')).toBeNull();
    expect(el.querySelector('[data-testid=cancel-p1]')).not.toBeNull();
    expect(el.querySelector('[data-testid=publish-p1]')).toBeNull();
  });

  it('filters by status', () => {
    flushMine();
    click('filter-DRAFT');

    const req = backend.expectOne((r) => r.url === `${BASE}/events/mine`);
    expect(req.request.params.get('status')).toBe('DRAFT');
    req.flush({ success: true, data: [] });
  });

  it('publishes a draft and reloads', () => {
    flushMine();
    click('publish-d1');

    backend.expectOne(`${BASE}/events/d1/publish`).flush({ success: true, data: events[0] });
    flushMine();
    expect(el.querySelector('[data-testid=notice]')?.textContent).toContain('Event published.');
  });

  it('asks before cancelling and does nothing when the user declines', () => {
    flushMine();
    confirmAnswer = false;
    click('cancel-p1');

    expect(confirmMessages[0]).toContain('Cancel "Live Show"?');
    backend.expectNone(`${BASE}/events/p1/cancel`);
  });

  it('deletes a draft after confirmation', () => {
    flushMine();
    click('delete-d1');

    const req = backend.expectOne(`${BASE}/events/d1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    flushMine([events[1]]);
    expect(el.querySelector('[data-testid=row-d1]')).toBeNull();
  });

  it('shows the empty state', () => {
    flushMine([]);
    expect(el.querySelector('[data-testid=empty]')).not.toBeNull();
  });
});
