import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authResponse, envelope } from '../../../testing/auth-fixtures';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';
import { type Role } from '../auth/auth.models';
import { AuthStore } from '../auth/auth.store';
import { API_BASE_URL } from '../config/api.config';
import { AppHeader } from './app-header';

const BASE = 'http://api.test/api/v1';

describe('AppHeader', () => {
  let fixture: ComponentFixture<AppHeader>;
  let store: AuthStore;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppHeader, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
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

  function signInAs(role: Role): void {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse('t', role)));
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
});
