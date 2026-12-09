import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { filter, map, type Observable, take } from 'rxjs';
import { type Role } from './auth.models';
import { AuthStore } from './auth.store';

/** Resolves once the startup session check has answered. */
function whenResolved<T>(project: (store: AuthStore) => T): Observable<T> {
  const store = inject(AuthStore);
  return toObservable(store.status).pipe(
    filter((status) => status !== 'unknown'),
    take(1),
    map(() => project(store)),
  );
}

function loginUrl(router: Router, returnUrl: string): UrlTree {
  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl } });
}

/** Signed-in users only; others go to the login page and come back afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return whenResolved((store) => store.isAuthenticated() || loginUrl(router, state.url));
};

/** Login / register pages: signed-in users are sent home instead. */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return whenResolved((store) => !store.isAuthenticated() || router.createUrlTree(['/']));
};

/** Signed-in users with one of `roles`; signed-in users without it see the forbidden page. */
export function roleGuard(...roles: [Role, ...Role[]]): CanActivateFn {
  return (_route, state) => {
    const router = inject(Router);
    return whenResolved((store) => {
      if (!store.isAuthenticated()) return loginUrl(router, state.url);
      return store.hasRole(...roles) || router.createUrlTree(['/forbidden']);
    });
  };
}
