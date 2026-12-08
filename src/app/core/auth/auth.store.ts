import { computed, Injectable, inject, signal } from '@angular/core';
import {
  BehaviorSubject,
  catchError,
  filter,
  finalize,
  map,
  type Observable,
  of,
  shareReplay,
  take,
  tap,
  throwError,
} from 'rxjs';
import { ApiError } from '../http/api-error';
import { AuthApi } from './auth.api';
import {
  type AuthSessionResponse,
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
  /** Translation key explaining why the last session ended, shown on the login page. */
  endedReasonKey: string | null;
}

const initialState: AuthState = {
  status: 'unknown',
  user: null,
  accessToken: null,
  endedReasonKey: null,
};

/**
 * Signal store for the signed-in user. The access token lives only in memory
 * (never localStorage), so an XSS payload cannot read a long-lived secret; a
 * page reload restores the session through the httpOnly refresh cookie.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly state = signal<AuthState>(initialState);
  private refreshInFlight: Observable<string> | null = null;

  readonly status = computed(() => this.state().status);
  readonly user = computed(() => this.state().user);
  readonly accessToken = computed(() => this.state().accessToken);
  readonly isAuthenticated = computed(() => this.state().status === 'authenticated');
  readonly role = computed(() => this.state().user?.role ?? null);
  readonly endedReasonKey = computed(() => this.state().endedReasonKey);

  /** Mirrors `status` synchronously, so guards can wait without effect scheduling. */
  private readonly status$ = new BehaviorSubject<AuthStatus>(initialState.status);

  hasRole(...roles: readonly Role[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  /** Emits once the initial session check has finished (guards wait on this). */
  whenResolved(): Observable<AuthStatus> {
    return this.status$.pipe(
      filter((status) => status !== 'unknown'),
      take(1),
    );
  }

  login(credentials: LoginRequest): Observable<User> {
    return this.api.login(credentials).pipe(map((session) => this.applySession(session)));
  }

  register(request: RegisterRequest): Observable<User> {
    return this.api.register(request).pipe(map((session) => this.applySession(session)));
  }

  /** Called once at startup: silently resumes the session if the refresh cookie is valid. */
  restoreSession(): Observable<boolean> {
    return this.refreshSession().pipe(
      map(() => true),
      catchError(() => of(false)),
    );
  }

  /**
   * Rotates the refresh cookie and returns a new access token. Single-flight:
   * concurrent callers (e.g. five requests that all hit 401 at once) share one
   * HTTP call, which matters because each refresh token works only once.
   */
  refreshSession(): Observable<string> {
    this.refreshInFlight ??= this.api.refresh().pipe(
      map((session) => {
        this.applySession(session);
        return session.accessToken;
      }),
      catchError((error: unknown) => {
        this.endSession(this.reasonFor(error));
        return throwError(() => error);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshInFlight;
  }

  logout(): Observable<void> {
    return this.api.logout().pipe(
      map(() => undefined),
      // Signing out locally must succeed even if the API is unreachable.
      catchError(() => of(undefined)),
      tap(() => this.endSession(null)),
    );
  }

  logoutEverywhere(): Observable<number> {
    return this.api.logoutEverywhere().pipe(
      map((response) => response.sessionsRevoked ?? 0),
      tap(() => this.endSession('auth.account.signedOutEverywhere')),
    );
  }

  /** Clears the in-memory session; `reasonKey` is shown on the next login screen. */
  endSession(reasonKey: string | null): void {
    this.setState({ ...initialState, status: 'anonymous', endedReasonKey: reasonKey });
  }

  clearEndedReason(): void {
    this.state.update((state) => ({ ...state, endedReasonKey: null }));
  }

  private applySession(session: AuthSessionResponse): User {
    this.setState({
      status: 'authenticated',
      user: session.user,
      accessToken: session.accessToken,
      endedReasonKey: null,
    });
    return session.user;
  }

  private setState(next: AuthState): void {
    this.state.set(next);
    this.status$.next(next.status);
  }

  /** A first visit without a cookie is not an "ended" session, so no message for it. */
  private reasonFor(error: unknown): string | null {
    if (!(error instanceof ApiError) || this.state().status === 'unknown') {
      return null;
    }
    return error.code === 'REFRESH_TOKEN_REUSED' ? error.translationKey : 'auth.sessionExpired';
  }
}
