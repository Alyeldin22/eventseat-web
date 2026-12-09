import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, type Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { AuthApi } from './auth.api';
import {
  type AuthResponse,
  type AuthStatus,
  type LoginRequest,
  type RegisterRequest,
  type Role,
  type User,
} from './auth.models';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
}

const ANONYMOUS: AuthState = { status: 'anonymous', user: null, accessToken: null };

/**
 * Single source of truth for the session.
 *
 * - The access token lives only in memory (never localStorage), so an XSS bug
 *   cannot read a long-lived credential. A page reload restores the session
 *   through the httpOnly refresh cookie (`restoreSession`).
 * - `refresh()` is single-flight: concurrent 401s share one refresh request,
 *   which matters because the API rotates refresh tokens and would treat two
 *   parallel refreshes as token reuse.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly state = signal<AuthState>({ status: 'unknown', user: null, accessToken: null });
  private refreshInFlight: Observable<string> | null = null;

  readonly status = computed(() => this.state().status);
  readonly user = computed(() => this.state().user);
  readonly accessToken = computed(() => this.state().accessToken);
  readonly isAuthenticated = computed(() => this.state().status === 'authenticated');
  readonly role = computed(() => this.state().user?.role ?? null);

  hasRole(...roles: Role[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  login(body: LoginRequest): Observable<User> {
    return this.api.login(body).pipe(map((response) => this.applySession(response)));
  }

  register(body: RegisterRequest): Observable<User> {
    return this.api.register(body).pipe(map((response) => this.applySession(response)));
  }

  /** Returns a fresh access token. Concurrent callers share the same request. */
  refresh(): Observable<string> {
    this.refreshInFlight ??= this.api.refresh().pipe(
      tap((response) => this.applySession(response)),
      map((response) => response.accessToken),
      catchError((error: unknown) => {
        this.state.set(ANONYMOUS);
        return throwError(() => error);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshInFlight;
  }

  /** Called once at startup: turns a surviving refresh cookie back into a session. Never errors. */
  restoreSession(): Observable<boolean> {
    return this.refresh().pipe(
      map(() => true),
      catchError(() => of(false)),
    );
  }

  /** Ends the session server-side; the local session is cleared even if the call fails. */
  logout(): Observable<void> {
    return this.api.logout().pipe(
      catchError(() => of(undefined)),
      tap(() => this.clear()),
    );
  }

  /** Drops the local session without calling the API (e.g. after a failed refresh). */
  clear(): void {
    this.state.set(ANONYMOUS);
  }

  private applySession(response: AuthResponse): User {
    this.state.set({
      status: 'authenticated',
      user: response.user,
      accessToken: response.accessToken,
    });
    return response.user;
  }
}
