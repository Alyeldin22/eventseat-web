import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authResponse } from '../../../../testing/auth-fixtures';
import { waitlistEntry } from '../../../../testing/pricing-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { AuthStore } from '../../../core/auth/auth.store';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { WaitlistPanel } from './waitlist-panel';

const BASE = 'http://api.test/api/v1';
const MINE = `${BASE}/events/e1/waitlist/me`;
const notFound = { status: 404, statusText: 'Not Found' };
const notFoundBody = { success: false, error: { code: 'NOT_FOUND', message: 'x' } };

describe('WaitlistPanel', () => {
  let fixture: ComponentFixture<WaitlistPanel>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  const q = (testId: string) => el.querySelector<HTMLElement>(`[data-testid=${testId}]`);
  const text = (testId: string) => q(testId)?.textContent?.replace(/\s+/g, ' ').trim();

  function render(signedIn: boolean): void {
    if (signedIn) {
      TestBed.inject(AuthStore).login({ email: 'a@b.c', password: 'x' }).subscribe();
      backend
        .expectOne(`${BASE}/auth/login`)
        .flush({ success: true, data: authResponse('t', 'ATTENDEE') });
    }
    fixture = TestBed.createComponent(WaitlistPanel);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('eventId', 'e1');
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WaitlistPanel, getTranslocoTestingModule()],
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

  it('asks guests to sign in and comes back to the event', () => {
    render(false);
    const link = q('waitlist-sign-in');
    expect(link?.getAttribute('href')).toBe('/auth/login?returnUrl=%2Fevents%2Fe1');
  });

  it('joins with the group size and accessibility need, then shows the place in line', () => {
    render(true);
    backend.expectOne(MINE).flush(notFoundBody, notFound);
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')).toBeNull();

    const quantity = q('waitlist-quantity') as HTMLInputElement;
    quantity.value = '3';
    quantity.dispatchEvent(new Event('change'));
    q('waitlist-accessible')!.click();
    q('waitlist-join')!.click();
    fixture.detectChanges();

    const join = backend.expectOne(`${BASE}/events/e1/waitlist`);
    expect(join.request.body).toEqual({ quantity: 3, accessible: true });
    join.flush({ success: true, data: waitlistEntry({ quantity: 3, position: 1 }) });
    fixture.detectChanges();

    expect(text('waitlist-position')).toBe('You are number 1 in line for 3 seats.');
  });

  it('shows an offer with a link to choose seats', () => {
    render(true);
    backend.expectOne(MINE).flush({
      success: true,
      data: waitlistEntry({
        status: 'OFFERED',
        position: null,
        offeredAt: '2026-12-09T10:00:00.000Z',
        offerExpiresAt: '2026-12-09T10:30:00.000Z',
      }),
    });
    fixture.detectChanges();

    expect(text('waitlist-offer')).toContain('Seats were released for you!');
    expect(q('waitlist-offer')?.querySelector('a')?.getAttribute('href')).toBe('/events/e1/book');
  });

  it('leaves the waitlist', () => {
    render(true);
    backend.expectOne(MINE).flush({ success: true, data: waitlistEntry() });
    fixture.detectChanges();
    expect(text('waitlist-position')).toContain('number 3');

    q('waitlist-leave')!.click();
    const leave = backend.expectOne(MINE);
    expect(leave.request.method).toBe('DELETE');
    leave.flush({ success: true, data: waitlistEntry({ status: 'LEFT', position: null }) });
    fixture.detectChanges();

    expect(text('waitlist-left')).toBe('You left the waitlist.');
    expect(q('waitlist-join')).not.toBeNull();
  });

  it('reloads the entry when the buyer had already joined elsewhere', () => {
    render(true);
    backend.expectOne(MINE).flush(notFoundBody, notFound);
    fixture.detectChanges();

    q('waitlist-join')!.click();
    backend
      .expectOne(`${BASE}/events/e1/waitlist`)
      .flush(
        { success: false, error: { code: 'WAITLIST_ALREADY_JOINED', message: 'x' } },
        { status: 409, statusText: 'Conflict' },
      );
    backend.expectOne(MINE).flush({ success: true, data: waitlistEntry({ position: 2 }) });
    fixture.detectChanges();

    expect(text('waitlist-position')).toContain('number 2');
  });
});
