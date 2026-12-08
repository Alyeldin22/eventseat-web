import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  provideRouter,
  Router,
  type RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { BehaviorSubject, filter, firstValueFrom, type Observable, take } from 'rxjs';
import { type AuthStatus, type Role } from './auth.models';
import { authGuard, guestGuard, roleGuard } from './auth.guards';
import { AuthStore } from './auth.store';

class FakeAuthStore {
  readonly status = new BehaviorSubject<AuthStatus>('unknown');
  role: Role | null = null;

  whenResolved(): Observable<AuthStatus> {
    return this.status.pipe(
      filter((s) => s !== 'unknown'),
      take(1),
    );
  }

  isAuthenticated(): boolean {
    return this.status.value === 'authenticated';
  }

  hasRole(...roles: Role[]): boolean {
    return this.role !== null && roles.includes(this.role);
  }

  signIn(role: Role): void {
    this.role = role;
    this.status.next('authenticated');
  }
}

describe('auth guards', () => {
  let store: FakeAuthStore;
  let router: Router;

  beforeEach(() => {
    store = new FakeAuthStore();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: store }],
    });
    router = TestBed.inject(Router);
  });

  function run(guard: CanActivateFn, url = '/account'): Promise<boolean | UrlTree> {
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
    return firstValueFrom(result as Observable<boolean | UrlTree>);
  }

  const serialize = (value: boolean | UrlTree): string | boolean =>
    value instanceof UrlTree ? router.serializeUrl(value) : value;

  describe('authGuard', () => {
    it('waits for the session check before deciding', async () => {
      const decision = run(authGuard);
      store.signIn('ATTENDEE');

      expect(await decision).toBeTrue();
    });

    it('redirects anonymous users to login with a return URL', async () => {
      store.status.next('anonymous');

      expect(serialize(await run(authGuard, '/account?tab=tickets'))).toBe(
        '/auth/login?returnUrl=%2Faccount%3Ftab%3Dtickets',
      );
    });
  });

  describe('guestGuard', () => {
    it('lets anonymous users see the login page', async () => {
      store.status.next('anonymous');

      expect(await run(guestGuard, '/auth/login')).toBeTrue();
    });

    it('sends signed-in users home', async () => {
      store.signIn('ATTENDEE');

      expect(serialize(await run(guestGuard, '/auth/login'))).toBe('/');
    });
  });

  describe('roleGuard', () => {
    const organizerOnly = roleGuard('ORGANIZER', 'ADMIN');

    it('allows matching roles', async () => {
      store.signIn('ORGANIZER');

      expect(await run(organizerOnly, '/organizer')).toBeTrue();
    });

    it('sends other roles home', async () => {
      store.signIn('ATTENDEE');

      expect(serialize(await run(organizerOnly, '/organizer'))).toBe('/');
    });

    it('sends anonymous users to login', async () => {
      store.status.next('anonymous');

      expect(serialize(await run(organizerOnly, '/organizer'))).toBe(
        '/auth/login?returnUrl=%2Forganizer',
      );
    });
  });
});
