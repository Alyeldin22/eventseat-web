import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { type Role } from './auth.models';
import { AuthStore } from './auth.store';

/**
 * Guards wait for the startup session check (`whenResolved`) so a reload on
 * a protected page does not bounce a signed-in user to the login screen.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  return store
    .whenResolved()
    .pipe(
      map(() =>
        store.isAuthenticated()
          ? true
          : router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } }),
      ),
    );
};

/** Keeps signed-in users away from the login and register pages. */
export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  return store
    .whenResolved()
    .pipe(map(() => (store.isAuthenticated() ? router.createUrlTree(['/']) : true)));
};

/** Role guard factory: `canActivate: [roleGuard('ORGANIZER', 'ADMIN')]`. */
export function roleGuard(...roles: readonly [Role, ...Role[]]): CanActivateFn {
  return (_route, state) => {
    const store = inject(AuthStore);
    const router = inject(Router);
    return store.whenResolved().pipe(
      map(() => {
        if (!store.isAuthenticated()) {
          return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
        }
        return store.hasRole(...roles) ? true : router.createUrlTree(['/']);
      }),
    );
  };
}
