import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { failure } from '../../../../testing/auth-fixtures';
import { eventDetails } from '../../../../testing/event-fixtures';
import { ticket } from '../../../../testing/ticket-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { type CheckInSummary } from '../data-access/check-in.models';
import { CheckInStore } from '../data-access/check-in.store';
import { CheckInPage } from './check-in-page';

const BASE = 'http://api.test/api/v1';
const URL = `${BASE}/events/e1/check-in`;

const summary = (checkedIn = 0): CheckInSummary => ({
  eventId: 'e1',
  issued: 4,
  checkedIn,
  remaining: 4 - checkedIn,
  voided: 1,
  opensAt: '2026-12-20T13:00:00.000Z',
  closesAt: '2026-12-20T22:00:00.000Z',
});

describe('CheckInPage', () => {
  let fixture: ComponentFixture<CheckInPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;
  let clock: number;

  const q = (selector: string) => el.querySelector<HTMLElement>(selector);
  const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const type = (code: string) => {
    const input = q('[data-testid=code-input]') as HTMLInputElement;
    input.value = code;
    q('[data-testid=check-in]')!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CheckInPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CheckInPage);
    el = fixture.nativeElement as HTMLElement;
    clock = 1_000_000;
    fixture.debugElement.injector.get(CheckInStore).now = () => clock;
    fixture.componentRef.setInput('id', 'e1');
    fixture.detectChanges();
    backend.expectOne(`${BASE}/events/e1`).flush({ success: true, data: eventDetails() });
    backend.expectOne({ method: 'GET', url: URL }).flush({ success: true, data: summary() });
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('shows the event and the door totals', () => {
    expect(text('[data-testid=check-in-event]')).toContain('Cairo Jazz Night');
    expect(text('[data-testid=checked-in-count]')).toBe('0 / 4');
    expect(text('[data-testid=remaining]')).toBe('4');
    expect(document.activeElement).toBe(q('[data-testid=code-input]'));
  });

  it('admits a typed code, shows the seat and updates the totals', () => {
    type('  abcde-12345 ');
    const req = backend.expectOne({ method: 'POST', url: URL });
    expect(req.request.body).toEqual({ code: 'abcde-12345' });
    expect((q('[data-testid=code-input]') as HTMLInputElement).value).toBe('');
    req.flush({
      success: true,
      data: { ticket: ticket({ status: 'CHECKED_IN' }), summary: summary(1) },
    });
    fixture.detectChanges();

    expect(text('[data-testid=admitted]')).toContain('Admitted');
    expect(text('[data-testid=admitted]')).toContain('Row A');
    expect(text('[data-testid=checked-in-count]')).toBe('1 / 4');
  });

  it('explains a rejection with the time in the reader’s locale', () => {
    type('ABCDE-12345');
    backend.expectOne({ method: 'POST', url: URL }).flush(
      {
        ...failure('TICKET_ALREADY_CHECKED_IN'),
        error: {
          code: 'TICKET_ALREADY_CHECKED_IN',
          message: 'x',
          details: { checkedInAt: '2026-12-20T18:42:00.000Z' },
        },
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(text('[data-testid=rejected]')).toContain('Not admitted');
    expect(text('[data-testid=rejection-reason]')).toMatch(/^Already checked in at .*\d.*\.$/);
    expect(text('[data-testid=rejection-reason]')).not.toContain('2026-12-20T');
  });

  it('ignores the same code again within a few seconds, then accepts it', () => {
    type('ABCDE-12345');
    backend
      .expectOne({ method: 'POST', url: URL })
      .flush(failure('TICKET_NOT_FOUND'), { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    type('ABCDE-12345');
    backend.expectNone({ method: 'POST', url: URL });

    clock += 5_000;
    type('ABCDE-12345');
    backend
      .expectOne({ method: 'POST', url: URL })
      .flush(failure('TICKET_NOT_FOUND'), { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid=history] li').length).toBe(1);
  });

  it('ignores empty input and scans while one is in flight', () => {
    type('   ');
    backend.expectNone({ method: 'POST', url: URL });

    type('FIRST-00001');
    const pending = backend.expectOne({ method: 'POST', url: URL });
    type('OTHER-00002');
    backend.expectNone({ method: 'POST', url: URL });
    pending.flush({ success: true, data: { ticket: ticket(), summary: summary(1) } });
  });
});
