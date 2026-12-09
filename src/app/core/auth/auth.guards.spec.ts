import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_BASE_URL } from '../config/api.config';
import { authGuard, guestGuard, roleGuard } from './auth.guards';
import { type Role } from './auth.models';
import { authResponse, envelope } from '../../../testing/auth-fixtures';
import { AuthStore } from './auth.store';

const BASE = 'http://api.test/api/v1';

@Component({ template: 'page', changeDetection: ChangeDetectionStrategy.OnPush })
class Page {}

describe('auth guards', () => {
  let store: AuthStore;
  let backend: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: Page },
          { path: 'auth/login', component: Page, canActivate: [guestGuard] },
          { path: 'account', component: Page, canActivate: [authGuard] },
          { path: 'organizer', component: Page, canActivate: [roleGuard('ORGANIZER', 'ADMIN')] },
          { path: 'forbidden', component: Page },
        ]),
      ],
    });
    store = TestBed.inject(AuthStore);
    backend = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const url = (): string => TestBed.inject(Router).url;

  function signInAs(role: Role): void {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse('t', role)));
  }

  it('waits for the startup session check before deciding', async () => {
    const navigation = harness.navigateByUrl('/account');
    expect(url()).toBe('/');

    store.clear();
    await navigation;

    expect(url()).toBe('/auth/login?returnUrl=%2Faccount');
  });

  it('lets signed-in users through authGuard', async () => {
    signInAs('ATTENDEE');
    await harness.navigateByUrl('/account');
    expect(url()).toBe('/account');
  });

  it('sends signed-in users away from the login page', async () => {
    signInAs('ATTENDEE');
    await harness.navigateByUrl('/auth/login');
    expect(url()).toBe('/');
  });

  it('shows the login page to guests', async () => {
    store.clear();
    await harness.navigateByUrl('/auth/login');
    expect(url()).toBe('/auth/login');
  });

  it('allows a matching role', async () => {
    signInAs('ORGANIZER');
    await harness.navigateByUrl('/organizer');
    expect(url()).toBe('/organizer');
  });

  it('sends other roles to the forbidden page', async () => {
    signInAs('ATTENDEE');
    await harness.navigateByUrl('/organizer');
    expect(url()).toBe('/forbidden');
  });

  it('sends guests to login from a role-guarded page', async () => {
    store.clear();
    await harness.navigateByUrl('/organizer');
    expect(url()).toBe('/auth/login?returnUrl=%2Forganizer');
  });
});
