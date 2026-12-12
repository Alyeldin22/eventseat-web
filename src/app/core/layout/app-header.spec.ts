import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authResponse, envelope } from '../../../testing/auth-fixtures';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';
import { type Role } from '../auth/auth.models';
import { AuthStore } from '../auth/auth.store';
import { API_BASE_URL } from '../config/api.config';
import { type FakeSocket, fakeSocketFactory } from '../../../testing/fake-socket';
import { SOCKET_FACTORY } from '../realtime/socket';
import { AppHeader } from './app-header';

const BASE = 'http://api.test/api/v1';

describe('AppHeader', () => {
  let fixture: ComponentFixture<AppHeader>;
  let store: AuthStore;
  let backend: HttpTestingController;
  let sockets: FakeSocket[];

  beforeEach(() => {
    const fake = fakeSocketFactory();
    sockets = fake.sockets;
    TestBed.configureTestingModule({
      imports: [AppHeader, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        { provide: SOCKET_FACTORY, useValue: fake.factory },
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(AuthStore);
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AppHeader);
  });

  afterEach(() => backend.verify());

  const q = (testId: string): HTMLElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector(`[data-testid=${testId}]`);

  function signInAs(role: Role, unread = 0): void {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse('t', role)));
    fixture.detectChanges();
    backend
      .expectOne(`${BASE}/notifications?limit=20`)
      .flush({ success: true, data: [], meta: { unread } });
    fixture.detectChanges();
  }

  it('shows nothing auth-related until the session check has answered', () => {
    fixture.detectChanges();

    expect(q('nav-sign-in')).toBeNull();
    expect(q('sign-out')).toBeNull();
  });

  it('offers sign in to guests', () => {
    store.clear();
    fixture.detectChanges();

    expect(q('nav-sign-in')?.textContent?.trim()).toBe('Sign in');
    expect(q('nav-bookings')).toBeNull();
  });

  it('shows the user name and hides organizer links from attendees', () => {
    signInAs('ATTENDEE');

    expect(q('nav-account')?.textContent?.trim()).toBe('Aly');
    expect(q('nav-bookings')?.textContent?.trim()).toBe('My bookings');
    expect(q('nav-organizer')).toBeNull();
  });

  it('shows the organizer link to organizers', () => {
    signInAs('ORGANIZER');
    expect(q('nav-organizer')).not.toBeNull();
  });

  it('signs out and goes home', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    signInAs('ATTENDEE');

    q('sign-out')?.click();
    backend.expectOne(`${BASE}/auth/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(store.isAuthenticated()).toBeFalse();
    expect(q('nav-sign-in')).not.toBeNull();
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('shows the notification bell with the unread count, updated live', () => {
    signInAs('ATTENDEE', 2);
    expect(q('unread-badge')?.textContent?.trim()).toBe('2');
    expect(q('bell')?.getAttribute('aria-label')).toBe('Notifications, 2 unread');

    sockets[0]!.accept();
    sockets[0]!.push('notification:new', {
      id: 'n9',
      type: 'HOLD_EXPIRED',
      data: { eventTitle: 'Cairo Jazz Night' },
      readAt: null,
      createdAt: '2026-12-12T18:00:00.000Z',
    });
    fixture.detectChanges();
    expect(q('unread-badge')?.textContent?.trim()).toBe('3');
  });

  it('opens the notification panel, marks an item read on click and closes on Escape', () => {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse('t')));
    fixture.detectChanges();
    backend.expectOne(`${BASE}/notifications?limit=20`).flush({
      success: true,
      data: [
        {
          id: 'n1',
          type: 'TICKET_CHECKED_IN',
          data: { ticketId: 't1', eventTitle: 'Cairo Jazz Night', row: 'C', number: 7 },
          readAt: null,
          createdAt: '2026-12-12T18:00:00.000Z',
        },
      ],
      meta: { unread: 1 },
    });
    fixture.detectChanges();

    q('bell')!.click();
    fixture.detectChanges();
    const item = q('notification-n1')!;
    expect(item.textContent).toContain('Welcome to Cairo Jazz Night!');
    expect(item.getAttribute('href')).toBe('/tickets/t1');

    spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    item.click();
    backend.expectOne({ method: 'POST', url: `${BASE}/notifications/n1/read` }).flush({
      success: true,
      data: {},
    });
    fixture.detectChanges();
    expect(q('unread-badge')).toBeNull();
    expect(q('notification-panel')).toBeNull();

    q('bell')!.click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(q('notification-panel')).toBeNull();
  });
});
